import {
  PART_OF_SPEECH_VALUES,
  PartOfSpeech,
} from '@/core/entities/flashcard.entity';

export const VALID_PARTS_OF_SPEECH = PART_OF_SPEECH_VALUES;

export type ValidPartOfSpeech = PartOfSpeech;

export interface CardPosAuditInput {
  frontText: string;
  backText: string;
  partOfSpeech: string | null;
  exampleSentence?: string | null;
}

const PREPOSITIONS = new Set([
  'about', 'above', 'according to', 'across', 'after', 'against', 'ahead of',
  'along', 'along with', 'among', 'apart from', 'around', 'at', 'away from',
  'because of', 'before', 'behind', 'below', 'beneath', 'beside', 'besides',
  'between', 'beyond', 'by', 'by means of', 'close to', 'concerning', 'despite',
  'down', 'due to', 'during', 'except', 'except for', 'far from', 'for', 'from',
  'in', 'in addition to', 'in front of', 'in spite of', 'inside', 'instead of',
  'into', 'near', 'next to', 'of', 'off', 'on', 'on behalf of', 'on top of',
  'onto', 'out', 'out of', 'outside', 'over', 'past', 'prior to', 'regarding',
  'regardless of', 'since', 'through', 'throughout', 'till', 'to', 'toward',
  'towards', 'under', 'underneath', 'until', 'up', 'up to', 'upon', 'via',
  'with', 'with respect to', 'within', 'without',
]);

const COMMON_ADVERBS = new Set([
  'abroad', 'actually', 'already', 'always', 'anywhere', 'apart', 'almost',
  'backward', 'barely', 'carefully', 'certainly', 'consequently', 'definitely',
  'downstairs', 'especially', 'eventually', 'ever', 'everywhere', 'extremely',
  'finally', 'forward', 'frequently', 'generally', 'hardly', 'hence', 'here',
  'however', 'immediately', 'indeed', 'instead', 'maybe', 'meanwhile',
  'meticulously', 'moreover', 'nearly', 'never', 'nevertheless', 'nowhere',
  'occasionally', 'often', 'ostensibly', 'otherwise', 'particularly', 'perhaps',
  'probably', 'quickly', 'quite', 'rarely', 'rather', 'really', 'recently',
  'seldom', 'sometimes', 'somewhere', 'soon', 'still', 'suddenly', 'there',
  'therefore', 'thus', 'today', 'together', 'tomorrow', 'truly', 'upstairs',
  'usually', 'yesterday', 'yet',
]);

const DETERMINERS = new Set([
  'a', 'an', 'the', 'this', 'that', 'these', 'those', 'each', 'every',
  'either', 'neither', 'much', 'many', 'some', 'any', 'no', 'several',
  'few', 'little', 'both', 'all', 'half', 'such',
]);

const CONJUNCTIONS = new Set([
  'although', 'and', 'because', 'but', 'even though', 'if', 'nor', 'or',
  'since', 'so', 'though', 'unless', 'until', 'whereas', 'whether', 'while', 'yet',
]);

const PRONOUNS = new Set([
  'all', 'another', 'any', 'anybody', 'anyone', 'anything', 'both', 'each',
  'either', 'everybody', 'everyone', 'everything', 'few', 'he', 'her', 'hers',
  'herself', 'him', 'himself', 'his', 'i', 'it', 'its', 'itself', 'many', 'me',
  'mine', 'neither', 'nobody', 'none', 'nothing', 'one', 'other', 'others',
  'our', 'ours', 'ourselves', 'she', 'some', 'somebody', 'someone', 'something',
  'that', 'their', 'theirs', 'them', 'themselves', 'these', 'they', 'this',
  'those', 'us', 'we', 'what', 'whatever', 'which', 'whichever', 'who', 'whoever',
  'whom', 'whose', 'you', 'your', 'yours', 'yourself', 'yourselves',
]);

const INTERJECTIONS = new Set([
  'aha', 'alas', 'bravo', 'cheers', 'goodbye', 'hello', 'hey', 'hi', 'hurray',
  'oh', 'oops', 'ouch', 'phew', 'shh', 'uh', 'well', 'whoa', 'wow', 'yay',
]);

const ADJECTIVES_ENDING_IN_LY = new Set([
  'chilly', 'costly', 'cowardly', 'daily', 'deadly', 'early', 'elderly',
  'friendly', 'ghastly', 'heavenly', 'holy', 'hourly', 'jolly', 'kindly',
  'likely', 'lively', 'lonely', 'lovely', 'manly', 'monthly', 'nightly',
  'only', 'orderly', 'quarterly', 'scholarly', 'silly', 'smelly', 'timely',
  'ugly', 'unlikely', 'weekly', 'womanly', 'worldly', 'yearly',
]);

const PHRASAL_PARTICLES = new Set([
  'about', 'across', 'after', 'ahead', 'along', 'apart', 'around', 'aside',
  'away', 'back', 'by', 'down', 'for', 'forward', 'from', 'in', 'into',
  'off', 'on', 'onto', 'out', 'over', 'round', 'through', 'to', 'together',
  'under', 'up', 'with',
]);

const COMMON_PHRASAL_VERBS_HEADS = new Set([
  'act', 'ask', 'back', 'blow', 'break', 'bring', 'call', 'calm', 'carry',
  'catch', 'check', 'clean', 'clear', 'close', 'come', 'count', 'cross', 'cut',
  'deal', 'do', 'draw', 'dress', 'drop', 'eat', 'end', 'fall', 'figure',
  'fill', 'find', 'focus', 'follow', 'get', 'give', 'go', 'grow', 'hand',
  'hang', 'head', 'help', 'hold', 'keep', 'kick', 'knock', 'lay', 'leave',
  'let', 'live', 'log', 'look', 'make', 'move', 'open', 'pass', 'pay', 'pick',
  'plan', 'play', 'point', 'pull', 'push', 'put', 'read', 'rely', 'run',
  'save', 'see', 'sell', 'send', 'set', 'show', 'shut', 'sign', 'sit', 'slow',
  'sort', 'speak', 'speed', 'stand', 'start', 'stay', 'step', 'stick', 'stop',
  'switch', 'take', 'talk', 'tear', 'tell', 'think', 'throw', 'tidy', 'try',
  'turn', 'use', 'wait', 'wake', 'walk', 'warm', 'wash', 'watch', 'wear',
  'work', 'write',
]);

// Order matters: check multi-word or unambiguous prefixes before single-word prefixes
const VI_VERB_PREFIXES = [
  'làm cho ', 'làm giảm', 'làm tăng', 'làm dịu', 'làm mất', 'làm việc',
  'cung cấp', 'từ chối', 'chấp nhận', 'theo dõi', 'trả lời', 'giúp đỡ',
  'nghiên cứu', 'bắt đầu', 'kết thúc', 'hoàn thành', 'tiếp tục', 'thay đổi',
  'phát triển', 'xây dựng', 'cải thiện', 'bảo vệ', 'tấn công', 'kiểm tra',
  'quản lý', 'điều khiển', 'tổ chức', 'tham gia', 'chia sẻ', 'so sánh',
  'giải thích', 'chứng minh', 'đồng ý', 'phản đối', 'quyết định', 'cố gắng',
  'sử dụng', 'đạt được', 'chuẩn bị', 'xuất hiện', 'biến mất', 'xảy ra',
  'tồn tại', 'thuộc về', 'bao gồm', 'ảnh hưởng đến', 'gây ra', 'ngăn chặn',
  'ngăn ngừa', 'cho phép', 'yêu cầu', 'đề nghị', 'gợi ý', 'hỗ trợ',
  'phục vụ', 'hoạt động', 'vận hành', 'kết nối', 'liên hệ', 'giải quyết',
  'xử lý', 'đánh giá', 'trao đổi', 'tiết kiệm', 'lãng phí', 'đầu tư',
  'sản xuất', 'tiêu thụ', 'phân phối', 'xuất khẩu', 'nhập khẩu', 'đăng ký',
  'đăng nhập', 'chỉnh sửa', 'cập nhật', 'di chuyển', 'du lịch', 'tìm kiếm',
  'tìm ra', 'chăm sóc', 'từ bỏ', 'hoãn lại', 'trì hoãn', 'giảm nhẹ',
  'giảm bớt', 'tăng cường', 'khẳng định', 'phân tích', 'tổng hợp', 'miêu tả',
  'mô tả', 'thảo luận', 'tranh luận', 'thuyết phục', 'khuyến khích', 'động viên',
  'làm ', 'đi ', 'ăn ', 'uống ', 'đặt ', 'giữ ', 'tạo ', 'tăng ', 'giảm ',
  'xem ', 'nhìn ', 'nghe ', 'nói ', 'viết ', 'đọc ', 'học ', 'đóng ', 'mở ',
  'bật ', 'tắt ', 'thắp ', 'chiếu ', 'chạy ', 'nhảy ', 'bay ', 'bơi ', 'ngủ ',
  'thức ', 'mua ', 'bán ', 'trả ', 'gửi ', 'nhận ', 'mang ', 'đem ', 'lấy ',
  'tặng ', 'biết ', 'hiểu ', 'nghĩ ', 'tin ', 'muốn ', 'thích ', 'yêu ',
  'ghét ', 'chọn ', 'tìm ', 'gặp ', 'thấy ', 'cảm thấy', 'trở nên', 'dừng ',
  'ngừng ', 'phá ', 'sửa ', 'khuyên ', 'mời ', 'hứa ', 'thử ', 'dùng ',
  'giành ', 'mất ', 'quên ', 'nhớ ', 'đợi ', 'chờ ', 'hy vọng', 'chứa ',
  'gồm ', 'tránh ', 'cấm ', 'buộc ', 'đo ', 'tính ', 'đếm ', 'cắt ',
  'gắn ', 'nối ', 'kéo ', 'đẩy ', 'nâng ', 'hạ ', 'rơi ', 'ngã ', 'đánh ',
  'bắt ', 'giết ', 'cứu ', 'chữa ', 'nuôi ', 'trồng ', 'nấu ', 'dọn ',
  'rửa ', 'lau ', 'quét ', 'mặc ', 'cởi ', 'đeo ', 'lái ', 'cưỡi ',
  'chuyển ', 'đổi ', 'vay ', 'mượn ', 'thuê ', 'tiêu ', 'tải ', 'lưu ',
  'xóa ', 'vẽ ', 'hát ', 'chơi ', 'cười ', 'khóc ', 'hét ', 'thở ', 'cắn ',
  'nhai ', 'nuốt ', 'ngửi ', 'nếm ', 'chạm ', 'sờ ', 'nắm ', 'ôm ', 'hôn ',
  'cưới ', 'sống ', 'chết ',
];

const VI_NOUN_PREFIXES = [
  'sự ', 'việc ', 'cái ', 'chiếc ', 'con ', 'người ', 'nhà ', 'cuốn ',
  'quyển ', 'tờ ', 'bức ', 'cơn ', 'niềm ', 'nỗi ', 'tính ', 'chất ',
  'hệ thống', 'kế hoạch', 'công việc', 'câu trả lời', 'câu hỏi', 'lời khuyên',
  'đồ uống', 'thức uống', 'đồ ăn', 'thức ăn', 'món ăn', 'loại ', 'nhóm ',
  'bộ ', 'phần ', 'khu vực', 'nơi ', 'chỗ ', 'thời gian', 'ánh sáng',
  'ngọn đèn', 'đồng hồ', 'sách ', 'cuốn sách', 'quyển sách', 'bài ', 'môn ',
  'ngành ', 'nghề ', 'chức vụ', 'vị trí', 'quyền ', 'luật ', 'chính sách',
  'vấn đề', 'nguyên nhân', 'kết quả', 'ảnh hưởng', 'tác động', 'lợi ích',
  'rủi ro', 'cơ hội', 'thách thức', 'khó khăn', 'giải pháp', 'phương pháp',
  'quá trình', 'chương trình', 'dự án', 'sản phẩm', 'dịch vụ', 'thị trường',
  'công ty', 'doanh nghiệp', 'tổ chức', 'chính phủ', 'xã hội', 'cộng đồng',
  'gia đình', 'bạn bè', 'đồng nghiệp', 'khách hàng', 'nhân viên', 'học sinh',
  'sinh viên', 'giáo viên', 'bác sĩ', 'kỹ sư', 'tác giả', 'chuyên gia',
  'tài liệu', 'dữ liệu', 'thông tin', 'kiến thức', 'kỹ năng', 'kinh nghiệm',
  'khả năng', 'năng lực', 'trình độ', 'bằng cấp', 'mục tiêu', 'kỷ lục',
  'chiến thắng', 'thất bại', 'hành động', 'hành vi', 'thái độ', 'cảm xúc',
  'tình cảm', 'tình yêu', 'hạnh phúc', 'sức khỏe', 'bệnh ', 'thuốc ',
  'không khí', 'môi trường', 'thiên nhiên', 'thời tiết', 'khí hậu',
  'hạn chót', 'hợp đồng', 'hóa đơn', 'báo cáo', 'thu nhập', 'chi phí',
];

const VI_ADJECTIVE_PREFIXES = [
  'một cách ', // checked first for adv, keep out of adj
];
void VI_ADJECTIVE_PREFIXES;

const VI_ADJ_KEYWORDS = [
  'đẹp', 'xấu', 'tốt', 'tệ', 'hay', 'dở', 'nhanh', 'chậm', 'cao', 'thấp',
  'dài', 'ngắn', 'rộng', 'hẹp', 'lớn', 'nhỏ', 'nặng', 'nhẹ', 'mạnh', 'yếu',
  'khỏe', 'ốm', 'nóng', 'lạnh', 'ấm', 'mát', 'khô', 'ẩm', 'ướt', 'sạch',
  'bẩn', 'mới', 'cũ', 'trẻ', 'già', 'giàu', 'nghèo', 'đắt', 'rẻ', 'dễ',
  'khó', 'đúng', 'sai', 'thật', 'rõ ràng', 'mơ hồ', 'quan trọng', 'cần thiết',
  'thiết yếu', 'hữu ích', 'vô ích', 'có ích', 'có hại', 'nguy hiểm', 'an toàn',
  'phổ biến', 'hiếm', 'đặc biệt', 'bình thường', 'tự nhiên', 'nhân tạo',
  'hiện đại', 'cổ điển', 'truyền thống', 'chuyên nghiệp', 'hiệu quả',
  'vui vẻ', 'buồn', 'giận', 'lo lắng', 'tự tin', 'bình tĩnh', 'kiên nhẫn',
  'chăm chỉ', 'lười biếng', 'thông minh', 'dũng cảm', 'nhút nhát', 'lịch sự',
  'thân thiện', 'tử tế', 'trung thực', 'công bằng', 'chính xác', 'phù hợp',
  'tương tự', 'khác biệt', 'độc lập', 'bền vững', 'linh hoạt', 'nghiêm trọng',
  'kiên cường', 'có thể', 'không thể', 'thuộc về', 'mang tính', 'đầy ',
  'trống rỗng', 'gần', 'xa', 'sáng', 'tối', 'nhạy cảm', 'chủ yếu', 'cơ bản',
  'chính thức', 'công khai', 'riêng tư', 'quốc tế', 'địa phương', 'toàn cầu',
  'học thuật', 'trống', 'kín', 'chặt', 'lỏng', 'sẵn sàng', 'bận rộn',
  'rảnh rỗi', 'nổi tiếng', 'quen thuộc', 'lạ lẫm', 'có mặt ở khắp',
];

const VI_ADVERB_PREFIXES = [
  'một cách ', 'luôn luôn', 'thường xuyên', 'hiếm khi', 'ít khi',
  'thỉnh thoảng', 'đôi khi', 'không bao giờ', 'hôm nay', 'hôm qua', 'ngày mai',
  'bây giờ', 'ngay lập tức', 'hoàn toàn', 'tuyệt đối', 'gần như',
  'hầu như', 'đặc biệt là', 'rõ ràng là', 'may mắn thay',
  'không may', 'vô cùng', 'cực kỳ', 'dần dần',
  'từ từ', 'đột nhiên', 'bỗng nhiên', 'cùng nhau', 'ở đây', 'ở đó', 'mọi nơi',
  'khắp nơi', 'trước hết', 'cuối cùng', 'nói chung',
  'hơn nữa', 'tuy nhiên', 'tuy thế', 'mặc dù vậy', 'do đó', 'vì vậy',
  'kết quả là', 'chắc chắn là', 'có lẽ',
  'vẫn còn',
];

const VI_PREPOSITION_PREFIXES = [
  'ở ', 'tại ', 'trên ', 'dưới ', 'trong ', 'ngoài ', 'giữa ', 'xuyên qua',
  'băng qua', 'hướng tới', 'về phía', 'trong suốt', 'mặc dù', 'bất chấp',
  'bất kể', 'do bởi', 'bởi vì', 'theo như', 'liên quan đến', 'về việc',
  'trước mặt', 'bên cạnh', 'vượt quá', 'phía dưới', 'phía trên', 'bên trong',
  'bên ngoài', 'đối với', 'thay vì', 'ngoại trừ', 'cùng với', 'cho đến khi',
  'kể từ',
];

const VI_PREPOSITION_EXACT = new Set([
  'ở', 'tại', 'trên', 'dưới', 'trong', 'ngoài', 'giữa', 'vì', 'bởi', 'theo',
  'bằng', 'từ', 'đến', 'cho', 'của', 'về', 'sau', 'trước', 'gần', 'qua', 'trừ',
]);

export function normalizePartOfSpeechTag(
  raw: string | null | undefined,
  frontText?: string
): ValidPartOfSpeech {
  const s = (raw ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');

  if (s === 'phrasal_verb' || s.includes('phrasal')) return 'phrasal_verb';
  if (s === 'collocation') return 'collocation';
  if (s === 'preposition' || s === 'prep' || s.includes('giới_từ')) {
    return 'preposition';
  }
  if (s === 'conjunction' || s === 'conj' || s.includes('liên_từ')) {
    return 'conjunction';
  }
  if (s === 'pronoun' || s === 'pron' || s.includes('đại_từ')) {
    return 'pronoun';
  }
  if (
    s === 'interjection' ||
    s === 'exclamation' ||
    s.includes('thán_từ')
  ) {
    return 'interjection';
  }
  if (s === 'noun' || s === 'n' || s.includes('danh_từ')) return 'noun';
  if (s === 'verb' || s === 'v' || s.includes('động_từ')) return 'verb';
  if (
    s === 'adjective' ||
    s === 'adj' ||
    s.includes('tính_từ')
  ) {
    return 'adjective';
  }
  if (
    s === 'adverb' ||
    s === 'adv' ||
    s.includes('phó_từ') ||
    s.includes('trạng_từ')
  ) {
    return 'adverb';
  }
  if (s === 'idiom' || s.includes('thành_ngữ')) return 'idiom';
  if (
    s === 'determiner' ||
    s === 'det' ||
    s.includes('hạn_định') ||
    s.includes('mạo_từ')
  ) {
    return 'determiner';
  }
  if (s === 'phrase' || s.includes('cụm')) return 'phrase';

  if (frontText && frontText.trim().includes(' ')) {
    return 'phrase';
  }
  return 'noun';
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripLeadingParen(clause: string): string {
  return clause
    .replace(/^\([^)]*\)\s*/g, '')
    .trim()
    .toLowerCase();
}

function detectPosFromExampleSentence(
  frontText: string,
  exampleSentence: string
): Partial<Record<'noun' | 'verb' | 'adjective' | 'adverb', number>> {
  const scores: Partial<Record<'noun' | 'verb' | 'adjective' | 'adverb', number>> = {};
  const w = escapeRegExp(frontText.trim());
  if (!w) return scores;

  // Noun frame: determiner + word + (end / prep / verb / comma)
  const nounRegex = new RegExp(
    `\\b(?:a|an|the|my|your|his|her|our|their|its|this|that|these|those|some|any|many|much|few|several|every|each|no|another)\\s+${w}(?:s|es)?(?=\\s*(?:[.,!?;:]|\\b(?:is|are|was|were|has|had|can|will|would|could|should|in|on|at|of|for|with|to|from|by|about|that|which|who)\\b|$))`,
    'i'
  );
  if (nounRegex.test(exampleSentence)) {
    scores.noun = (scores.noun ?? 0) + 3;
  }

  // Adj frame: determiner + word + noun/adj, OR linking verb + (adv) + word + end/prep
  const adjBeforeNounRegex = new RegExp(
    `\\b(?:a|an|the|my|your|his|her|our|their|this|that|very|so|quite|extremely)\\s+${w}\\s+[a-z]{3,}`,
    'i'
  );
  const adjAfterLinkingRegex = new RegExp(
    `\\b(?:is|am|are|was|were|be|been|being|seem|seems|seemed|feel|feels|felt|become|becomes|became|look|looks|looked|stay|stays|remain|remains)\\s+(?:very|so|too|quite|extremely|really\\s+)?${w}(?=\\s*(?:[.,!?;:]|\\b(?:to|for|with|in|at|on|that|and|but)\\b|$))`,
    'i'
  );
  if (adjBeforeNounRegex.test(exampleSentence) || adjAfterLinkingRegex.test(exampleSentence)) {
    scores.adjective = (scores.adjective ?? 0) + 3;
  }

  // Verb frame: to / modal / do + word, OR subject pronoun + word
  const verbModalRegex = new RegExp(
    `\\b(?:to|can|could|will|would|shall|should|may|might|must|do|does|did|don't|doesn't|didn't|let's|please|help\\s+to)\\s+${w}\\b`,
    'i'
  );
  const verbPronounRegex = new RegExp(
    `\\b(?:i|you|we|they)\\s+${w}\\b`,
    'i'
  );
  const verbInflectedRegex = new RegExp(`\\b${w}(?:ed|ing)\\b`, 'i');
  if (
    verbModalRegex.test(exampleSentence) ||
    verbPronounRegex.test(exampleSentence) ||
    (frontText.trim().length >= 3 && verbInflectedRegex.test(exampleSentence))
  ) {
    scores.verb = (scores.verb ?? 0) + 3;
  }

  // Adverb frame: only boost when word morphology/lexicon is adverbial
  const frontLower = frontText.trim().toLowerCase();
  const isCandidateAdverb =
    COMMON_ADVERBS.has(frontLower) ||
    (frontLower.endsWith('ly') && !ADJECTIVES_ENDING_IN_LY.has(frontLower));

  if (isCandidateAdverb) {
    scores.adverb = (scores.adverb ?? 0) + 2;
    const advSentenceRegex = new RegExp(
      `(?:^${w}\\s*,|\\b(?:is|am|are|was|were|can|could|will|would|should|has|have|had)\\s+${w}\\b|\\b${w}\\s+(?:good|bad|important|different|clear|easy|hard|difficult|useful|possible|likely|true)\\b)`,
      'i'
    );
    if (advSentenceRegex.test(exampleSentence)) {
      scores.adverb = (scores.adverb ?? 0) + 2;
    }
  }

  return scores;
}

/**
 * Infers the most accurate part_of_speech for a flashcard by cross-checking:
 * 1) Closed-class / multi-word structure of front_text
 * 2) Vietnamese meaning (back_text) — primary semantic cue
 * 3) Syntactic context in example_sentence
 */
export function inferPartOfSpeechFromCard(
  input: CardPosAuditInput
): ValidPartOfSpeech {
  const front = input.frontText.trim();
  const frontLower = front.toLowerCase();
  const currentNormalized = normalizePartOfSpeechTag(
    input.partOfSpeech,
    front
  );

  // 1. Multi-word expressions (check compound prepositions & conjunctions BEFORE generic 'phrase')
  const words = frontLower.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    if (PREPOSITIONS.has(frontLower)) return 'preposition';
    if (CONJUNCTIONS.has(frontLower)) return 'conjunction';
    const head = words[0]!;
    const second = words[1]!;
    if (
      words.length <= 3 &&
      COMMON_PHRASAL_VERBS_HEADS.has(head) &&
      PHRASAL_PARTICLES.has(second)
    ) {
      return 'phrasal_verb';
    }
    if (currentNormalized === 'phrasal_verb') return 'phrasal_verb';
    if (currentNormalized === 'collocation') return 'collocation';
    if (currentNormalized === 'idiom') return 'idiom';
    return 'phrase';
  }

  // 2. Closed-class single words (cross-check Vietnamese meaning & sentence position)
  if (INTERJECTIONS.has(frontLower)) return 'interjection';
  if (DETERMINERS.has(frontLower) && currentNormalized === 'determiner') {
    return 'determiner';
  }
  const primaryViClause = stripLeadingParen(
    input.backText.split(/[;,]/)[0] ?? ''
  );
  if (
    PRONOUNS.has(frontLower) &&
    (currentNormalized === 'pronoun' ||
      /^(?:chúng tôi|chúng ta|tôi|bạn|anh ấy|cô ấy|họ|nó|ai đó|cái gì|điều gì|một điều gì|một việc gì)/.test(
        primaryViClause
      ))
  ) {
    return 'pronoun';
  }
  if (CONJUNCTIONS.has(frontLower) && currentNormalized === 'conjunction') {
    return 'conjunction';
  }
  const hasViPrepMeaning =
    VI_PREPOSITION_EXACT.has(primaryViClause) ||
    VI_PREPOSITION_PREFIXES.some((p) => primaryViClause.startsWith(p));
  const hasPrepSentenceFrame = Boolean(
    input.exampleSentence &&
      new RegExp(
        `\\b${escapeRegExp(front)}\\s+(?:the|a|an|my|your|his|her|our|their|its|this|that|these|those|[a-z]+ing)\\b`,
        'i'
      ).test(input.exampleSentence)
  );

  if (
    PREPOSITIONS.has(frontLower) &&
    (currentNormalized === 'preposition' ||
      /\(\s*prep\s*\)/i.test(input.backText) ||
      hasViPrepMeaning ||
      hasPrepSentenceFrame)
  ) {
    return 'preposition';
  }

  const hasViAdvMeaning = VI_ADVERB_PREFIXES.some(
    (p) => primaryViClause.startsWith(p) || primaryViClause === p.trim()
  );
  if (
    COMMON_ADVERBS.has(frontLower) &&
    (currentNormalized === 'adverb' ||
      /\(\s*adv\s*\)/i.test(input.backText) ||
      hasViAdvMeaning)
  ) {
    return 'adverb';
  }

  // 3. Score Vietnamese meaning clauses in back_text
  const scores: Record<'noun' | 'verb' | 'adjective' | 'adverb', number> = {
    noun: 0,
    verb: 0,
    adjective: 0,
    adverb: 0,
  };

  // Explicit POS marker inside back_text like "(v)", "(n)", "(adj)"
  if (/\(\s*v\s*\)/i.test(input.backText)) scores.verb += 6;
  if (/\(\s*n\s*\)/i.test(input.backText)) scores.noun += 6;
  if (/\(\s*adj\s*\)/i.test(input.backText)) scores.adjective += 6;
  if (/\(\s*adv\s*\)/i.test(input.backText)) scores.adverb += 6;

  const clauses = input.backText
    .split(/[;,]/)
    .map(stripLeadingParen)
    .filter(Boolean);

  const primaryClause = clauses[0] ?? '';

  // Check adverb markers first (e.g. "một cách nhanh chóng")
  for (const prefix of VI_ADVERB_PREFIXES) {
    if (primaryClause.startsWith(prefix)) {
      scores.adverb += 6;
      break;
    }
  }

  // Check noun classifiers / prefixes on primary clause
  for (const prefix of VI_NOUN_PREFIXES) {
    if (primaryClause.startsWith(prefix) || primaryClause === prefix.trim()) {
      scores.noun += 5;
      break;
    }
  }

  // Check verb prefixes on primary clause (unless primary clause already matched noun classifier like "sự ...", "đồ uống")
  if (scores.noun === 0) {
    for (const prefix of VI_VERB_PREFIXES) {
      if (primaryClause.startsWith(prefix) || primaryClause === prefix.trim()) {
        scores.verb += 5;
        break;
      }
    }
  }

  // Check adjective keywords on primary clause
  if (scores.adverb === 0) {
    for (const kw of VI_ADJ_KEYWORDS) {
      if (
        primaryClause === kw.trim() ||
        primaryClause.startsWith(kw) ||
        (primaryClause.length <= 28 && primaryClause.includes(kw))
      ) {
        scores.adjective += 4;
        break;
      }
    }
  }

  // Secondary clauses contribute +1
  for (const clause of clauses.slice(1, 3)) {
    if (VI_ADVERB_PREFIXES.some((p) => clause.startsWith(p))) scores.adverb += 1;
    if (VI_NOUN_PREFIXES.some((p) => clause.startsWith(p) || clause === p.trim())) {
      scores.noun += 1;
    }
    if (VI_VERB_PREFIXES.some((p) => clause.startsWith(p) || clause === p.trim())) {
      scores.verb += 1;
    }
    if (VI_ADJ_KEYWORDS.some((kw) => clause.startsWith(kw) || clause === kw.trim())) {
      scores.adjective += 1;
    }
  }

  // 4. Syntactic context from example_sentence
  if (input.exampleSentence) {
    const sentScores = detectPosFromExampleSentence(
      front,
      input.exampleSentence
    );
    if (sentScores.noun) scores.noun += sentScores.noun;
    if (sentScores.verb) scores.verb += sentScores.verb;
    if (sentScores.adjective) scores.adjective += sentScores.adjective;
    if (sentScores.adverb) scores.adverb += sentScores.adverb;
  }

  // 5. Morphology tie-breaker for -ly adverbs
  if (
    frontLower.endsWith('ly') &&
    !ADJECTIVES_ENDING_IN_LY.has(frontLower) &&
    scores.adverb >= scores.adjective
  ) {
    scores.adverb += 2;
  }

  // Pick highest scoring open class; if zero signal, keep normalized current POS
  const candidates: Array<{ pos: 'noun' | 'verb' | 'adjective' | 'adverb'; score: number }> = [
    { pos: 'verb', score: scores.verb },
    { pos: 'noun', score: scores.noun },
    { pos: 'adjective', score: scores.adjective },
    { pos: 'adverb', score: scores.adverb },
  ];

  candidates.sort((a, b) => b.score - a.score);
  const top = candidates[0]!;
  const second = candidates[1]!;

  if (top.score === 0) {
    return currentNormalized;
  }

  // If tied on score, prefer current POS if it is among the tied leaders
  if (
    top.score === second.score &&
    (currentNormalized === top.pos || currentNormalized === second.pos)
  ) {
    return currentNormalized;
  }

  return top.pos;
}

function isSimpleInflectionOf(candidate: string, base: string): boolean {
  const c = candidate.trim().toLowerCase();
  const b = base.trim().toLowerCase();
  if (!c || !b) return false;
  if (c === b) return true;

  const inflections = [
    `${b}s`,
    `${b}es`,
    `${b}ed`,
    `${b}d`,
    `${b}ing`,
    b.endsWith('y') ? `${b.slice(0, -1)}ies` : '',
    b.endsWith('y') ? `${b.slice(0, -1)}ied` : '',
    b.endsWith('e') ? `${b.slice(0, -1)}ing` : '',
  ].filter(Boolean);

  return inflections.includes(c);
}

/**
 * Cleans card synonyms:
 * - Removes empty, malformed, numeric/formula strings (e.g. H2O), long explanations (>3 words or >32 chars)
 * - Removes exact or inflected duplicates of frontText
 * - Filters out synonyms known to belong strictly to a different part_of_speech
 */
export function cleanSynonymsForCard(params: {
  frontText: string;
  partOfSpeech: string | null;
  synonyms: string[];
  wordPosLookup?: Map<string, Set<ValidPartOfSpeech>>;
}): string[] {
  const targetPos = normalizePartOfSpeechTag(
    params.partOfSpeech,
    params.frontText
  );
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const raw of params.synonyms) {
    const candidate = raw
      .trim()
      .replace(/^["'`•\-]+|["'`.,;!?]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!candidate) continue;
    if (candidate.length < 2 || candidate.length > 32) continue;

    // Must be English words/phrases only (no digits like H2O, no parentheses, colons, slashes)
    if (!/^[a-zA-Z][a-zA-Z\s\-']*[a-zA-Z]$/.test(candidate)) continue;

    const wordParts = candidate.split(/\s+/);
    if (wordParts.length > 3) continue;

    if (isSimpleInflectionOf(candidate, params.frontText)) continue;

    const lower = candidate.toLowerCase();
    if (seen.has(lower)) continue;

    // Morphological POS guard
    const looksLikeAdverb =
      lower.endsWith('ly') && !ADJECTIVES_ENDING_IN_LY.has(lower);
    if (targetPos === 'noun' || targetPos === 'verb' || targetPos === 'adjective') {
      if (looksLikeAdverb) continue;
    }

    // Cross-card POS consistency guard if wordPosLookup is provided
    if (params.wordPosLookup) {
      const knownPosSet = params.wordPosLookup.get(lower);
      if (knownPosSet && knownPosSet.size > 0 && !knownPosSet.has(targetPos)) {
        // Allow phrasal_verb <-> verb or phrase <-> collocation compatibility
        const compatible =
          (targetPos === 'verb' && knownPosSet.has('phrasal_verb')) ||
          (targetPos === 'phrasal_verb' && knownPosSet.has('verb')) ||
          (targetPos === 'phrase' && knownPosSet.has('collocation')) ||
          (targetPos === 'collocation' && knownPosSet.has('phrase'));
        if (!compatible) {
          continue;
        }
      }
    }

    seen.add(lower);
    cleaned.push(lower);
    if (cleaned.length >= 6) break;
  }

  return cleaned;
}

import {
  PART_OF_SPEECH_VALUES,
  PartOfSpeech,
} from '@/core/entities/flashcard.entity';
import {
  inferPartOfSpeechFromCard,
  normalizePartOfSpeechTag,
} from '@/core/services/vocab-sanitization.service';

export type AuditSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface CardQualityIssue {
  code: string;
  ruleGroup: number; // 1..9 (12 criteria grouped cleanly)
  severity: AuditSeverity;
  field:
    | 'front_text'
    | 'back_text'
    | 'part_of_speech'
    | 'ipa'
    | 'example_sentence'
    | 'example_translation'
    | 'synonyms'
    | 'usage_note'
    | 'deck'
    | 'position';
  message: string;
}

export interface CardAuditInput {
  id?: string;
  front_text: string | null | undefined;
  back_text: string | null | undefined;
  part_of_speech?: string | null;
  ipa?: string | null;
  example_sentence?: string | null;
  example_translation?: string | null;
  synonyms?: string[] | null;
  usage_note?: string | null;
  position?: number | null;
}

export interface DeckContextInput {
  slug?: string | null;
  title?: string | null;
  topic?: string | null;
  cefr_level?: string | null;
  goal?: string | null;
}

export interface DictCacheEntry {
  word: string;
  found: boolean;
  ipas: string[];
  partsOfSpeech: string[];
  synonyms: string[];
  meaningsCount?: number;
}

export const CANONICAL_POS_SET = new Set<string>(PART_OF_SPEECH_VALUES);

// 1. Polysemy Watchlist (65+ high-frequency polysemous words)
export const POLYSEMY_CONTEXT_RULES: Record<
  string,
  Array<{
    deckPattern: RegExp;
    expectedViPattern: RegExp;
    forbiddenViPattern?: RegExp;
    hint: string;
  }>
> = {
  bank: [
    {
      deckPattern: /finance|money|business|toeic|econ|office|shop|career/i,
      expectedViPattern: /ngân hàng/i,
      forbiddenViPattern: /bờ sông|bờ hồ/i,
      hint: 'Deck tài chính/kinh doanh: "bank" phải mang nghĩa ngân hàng',
    },
    {
      deckPattern: /nature|geo|river|water|landscape|environment|travel/i,
      expectedViPattern: /bờ sông|bờ hồ|bãi cạn|ngân hàng/i,
      hint: 'Deck tự nhiên/địa lý: kiểm tra nghĩa bờ sông vs ngân hàng',
    },
  ],
  book: [
    {
      deckPattern: /travel|hotel|airport|restaurant|dining|hospitality/i,
      expectedViPattern: /đặt chỗ|đặt phòng|đặt vé|đặt bàn|đặt trước/i,
      hint: 'Deck du lịch/nhà hàng: "book" thường là động từ đặt chỗ/đặt phòng',
    },
  ],
  spring: [
    {
      deckPattern: /weather|season|nature|climate|time/i,
      expectedViPattern: /mùa xuân|suối nước nóng|suối/i,
      forbiddenViPattern: /lò xo/i,
      hint: 'Deck mùa/thiên nhiên: "spring" là mùa xuân hoặc con suối, không phải lò xo',
    },
  ],
  charge: [
    {
      deckPattern: /finance|shop|business|hotel|travel|money|toeic/i,
      expectedViPattern: /phí|tính phí|thu phí|phụ phí|thanh toán|phụ trách/i,
      hint: 'Deck tài chính/kinh doanh: "charge" là phí/tính phí/phụ trách',
    },
    {
      deckPattern: /tech|device|digital|science|physics|energy/i,
      expectedViPattern: /sạc|điện tích|nạp điện/i,
      hint: 'Deck công nghệ/khoa học: "charge" là sạc pin/điện tích',
    },
    {
      deckPattern: /law|crime|justice|legal/i,
      expectedViPattern: /buộc tội|cáo buộc|tội danh/i,
      hint: 'Deck luật/tội phạm: "charge" là buộc tội/cáo buộc',
    },
  ],
  mouse: [
    {
      deckPattern: /tech|computer|digital|office|it|software/i,
      expectedViPattern: /chuột máy tính|con chuột/i,
      hint: 'Deck công nghệ: "mouse" cần rõ nghĩa chuột máy tính',
    },
  ],
  cloud: [
    {
      deckPattern: /tech|computer|digital|it|software/i,
      expectedViPattern: /đám mây|điện toán đám mây/i,
      hint: 'Deck công nghệ: "cloud" là điện toán đám mây',
    },
  ],
  bug: [
    {
      deckPattern: /tech|computer|digital|it|software/i,
      expectedViPattern: /lỗi phần mềm|lỗi hệ thống|lỗi lập trình/i,
      forbiddenViPattern: /con bọ|côn trùng/i,
      hint: 'Deck công nghệ: "bug" là lỗi phần mềm, không phải con bọ',
    },
  ],
  cookie: [
    {
      deckPattern: /tech|computer|digital|web|internet/i,
      expectedViPattern: /tệp cookie|cookie trình duyệt|dữ liệu phiên/i,
      forbiddenViPattern: /bánh quy/i,
      hint: 'Deck công nghệ: "cookie" là dữ liệu cookie trình duyệt',
    },
    {
      deckPattern: /food|drink|cafe|cook|bakery|restaurant/i,
      expectedViPattern: /bánh quy/i,
      hint: 'Deck ẩm thực: "cookie" là bánh quy',
    },
  ],
  plant: [
    {
      deckPattern: /industry|factory|energy|business|toeic|manufactur/i,
      expectedViPattern: /nhà máy|xí nghiệp|cơ sở sản xuất|thực vật|cây/i,
      hint: 'Deck công nghiệp/kinh doanh: kiểm tra nghĩa nhà máy vs thực vật',
    },
    {
      deckPattern: /nature|garden|botany|environment|forest/i,
      expectedViPattern: /cây|thực vật|trồng/i,
      forbiddenViPattern: /nhà máy/i,
      hint: 'Deck thiên nhiên: "plant" là cây/thực vật/trồng cây',
    },
  ],
  patient: [
    {
      deckPattern: /health|medical|hospital|doctor|illness|body/i,
      expectedViPattern: /bệnh nhân/i,
      hint: 'Deck y tế: "patient" là bệnh nhân (noun)',
    },
    {
      deckPattern: /personality|emotion|character|mindset|trait/i,
      expectedViPattern: /kiên nhẫn|nhẫn nại/i,
      hint: 'Deck tính cách: "patient" là kiên nhẫn (adj)',
    },
  ],
  bill: [
    {
      deckPattern: /restaurant|dining|shop|finance|money|hotel/i,
      expectedViPattern: /hóa đơn|tờ tiền|chi phí/i,
      hint: 'Deck nhà hàng/tài chính: "bill" là hóa đơn/tờ tiền',
    },
    {
      deckPattern: /law|politics|government|society/i,
      expectedViPattern: /dự luật|hóa đơn/i,
      hint: 'Deck chính trị/luật: kiểm tra nghĩa dự luật',
    },
  ],
  tip: [
    {
      deckPattern: /restaurant|dining|hotel|travel|service/i,
      expectedViPattern: /tiền boa|tiền thưởng|mẹo/i,
      hint: 'Deck nhà hàng/du lịch: "tip" thường là tiền boa hoặc mẹo',
    },
  ],
  date: [
    {
      deckPattern: /fruit|food|nutrition/i,
      expectedViPattern: /quả chà là|chà là/i,
      hint: 'Deck trái cây: "date" là quả chà là',
    },
    {
      deckPattern: /love|relationship|social|dating/i,
      expectedViPattern: /hẹn hò|buổi hẹn/i,
      hint: 'Deck tình cảm: "date" là buổi hẹn hò',
    },
  ],
  seal: [
    {
      deckPattern: /animal|marine|ocean|nature|wildlife/i,
      expectedViPattern: /hải cẩu/i,
      forbiddenViPattern: /niêm phong|con dấu/i,
      hint: 'Deck động vật biển: "seal" là con hải cẩu',
    },
  ],
  bat: [
    {
      deckPattern: /animal|nature|wildlife/i,
      expectedViPattern: /con dơi|dơi/i,
      forbiddenViPattern: /gậy bóng chày|vợt/i,
      hint: 'Deck động vật: "bat" là con dơi',
    },
    {
      deckPattern: /sport|game|fitness/i,
      expectedViPattern: /gậy đánh bóng|vợt bóng bàn|gậy bóng chày/i,
      forbiddenViPattern: /con dơi/i,
      hint: 'Deck thể thao: "bat" là gậy bóng chày/vợt',
    },
  ],
  jam: [
    {
      deckPattern: /food|breakfast|cook|fruit/i,
      expectedViPattern: /mứt/i,
      forbiddenViPattern: /tắc đường|kẹt xe/i,
      hint: 'Deck ẩm thực: "jam" là mứt',
    },
    {
      deckPattern: /traffic|transport|commute|city|travel/i,
      expectedViPattern: /tắc đường|kẹt xe|ùn tắc/i,
      forbiddenViPattern: /mứt/i,
      hint: 'Deck giao thông: "jam" là tắc đường/kẹt xe',
    },
  ],
  sink: [
    {
      deckPattern: /house|home|kitchen|furniture|room/i,
      expectedViPattern: /bồn rửa|chậu rửa/i,
      hint: 'Deck nhà cửa/bếp: "sink" là bồn rửa',
    },
  ],
  interest: [
    {
      deckPattern: /finance|money|bank|toeic|econ|invest/i,
      expectedViPattern: /lãi suất|tiền lãi|lợi ích|sự quan tâm/i,
      hint: 'Deck tài chính: kiểm tra nghĩa lãi suất/tiền lãi',
    },
  ],
  capital: [
    {
      deckPattern: /finance|money|business|toeic|econ|invest/i,
      expectedViPattern: /vốn|nguồn vốn|tư bản/i,
      hint: 'Deck tài chính/kinh doanh: "capital" là nguồn vốn/tư bản',
    },
    {
      deckPattern: /geo|city|country|travel|culture/i,
      expectedViPattern: /thủ đô/i,
      hint: 'Deck địa lý/du lịch: "capital" là thủ đô',
    },
  ],
  cell: [
    {
      deckPattern: /biology|science|health|body|medical/i,
      expectedViPattern: /tế bào/i,
      hint: 'Deck sinh học/y tế: "cell" là tế bào',
    },
    {
      deckPattern: /crime|law|prison|justice/i,
      expectedViPattern: /phòng giam|xà lim/i,
      hint: 'Deck luật/tội phạm: "cell" là phòng giam',
    },
  ],
  pitch: [
    {
      deckPattern: /business|startup|marketing|office|work/i,
      expectedViPattern: /bài thuyết trình|chào hàng|kêu gọi đầu tư|chào dự án/i,
      hint: 'Deck kinh doanh: "pitch" là bài thuyết trình chào dự án',
    },
    {
      deckPattern: /sport|football|soccer/i,
      expectedViPattern: /sân cỏ|sân bóng|ném bóng/i,
      hint: 'Deck thể thao: "pitch" là sân bóng/cú ném',
    },
    {
      deckPattern: /music|art|sound/i,
      expectedViPattern: /cao độ|tông giọng/i,
      hint: 'Deck âm nhạc: "pitch" là cao độ âm thanh',
    },
  ],
  coach: [
    {
      deckPattern: /sport|fitness|gym/i,
      expectedViPattern: /huấn luyện viên|huấn luyện/i,
      hint: 'Deck thể thao: "coach" là huấn luyện viên',
    },
    {
      deckPattern: /transport|travel|vehicle/i,
      expectedViPattern: /xe khách|xe đò|toa tàu|huấn luyện viên/i,
      hint: 'Deck giao thông/du lịch: kiểm tra nghĩa xe khách đường dài',
    },
  ],
  branch: [
    {
      deckPattern: /business|office|finance|bank|toeic|company/i,
      expectedViPattern: /chi nhánh|phân nhánh/i,
      hint: 'Deck kinh doanh: "branch" là chi nhánh',
    },
    {
      deckPattern: /nature|tree|forest|plant/i,
      expectedViPattern: /cành cây|nhánh cây/i,
      hint: 'Deck thiên nhiên: "branch" là cành cây',
    },
  ],
  draft: [
    {
      deckPattern: /office|email|writing|business|work|academic/i,
      expectedViPattern: /bản nháp|bản thảo|soạn thảo/i,
      hint: 'Deck công sở/viết: "draft" là bản nháp/soạn thảo',
    },
  ],
  current: [
    {
      deckPattern: /ocean|water|river|marine|nature|physics|science/i,
      expectedViPattern: /dòng chảy|hải lưu|dòng điện|hiện tại/i,
      hint: 'Deck thiên nhiên/khoa học: kiểm tra nghĩa dòng chảy/dòng điện',
    },
  ],
  season: [
    {
      deckPattern: /food|cook|kitchen|spice|restaurant/i,
      expectedViPattern: /nêm nếm|gia vị|ướp/i,
      forbiddenViPattern: /mùa xuân|mùa trong năm/i,
      hint: 'Deck nấu ăn: "season" là nêm nếm gia vị',
    },
  ],
};

// 2. False Friends & Commonly Mistranslated Vietnamese Traps
export const FALSE_FRIEND_RULES: Record<
  string,
  {
    wrongPattern: RegExp;
    expectedHint: string;
    canonicalMeaningExample: string;
  }
> = {
  actually: {
    wrongPattern: /(?:^|[,;\s])hiện tại(?:[,;\s]|$)|hiện nay/i,
    expectedHint: '"actually" = thực ra / trên thực tế (KHÔNG phải "hiện tại")',
    canonicalMeaningExample: 'thực ra, trên thực tế',
  },
  eventually: {
    wrongPattern: /(?:^|[,;\s])có thể(?:[,;\s]|$)|ngẫu nhiên|tình cờ/i,
    expectedHint: '"eventually" = cuối cùng thì / rốt cuộc (KHÔNG phải "có thể")',
    canonicalMeaningExample: 'cuối cùng thì, rốt cuộc',
  },
  sensible: {
    wrongPattern: /nhạy cảm|dễ xúc động/i,
    expectedHint: '"sensible" = hợp lý, thực tế, biết điều (KHÔNG phải "nhạy cảm")',
    canonicalMeaningExample: 'hợp lý, thực tế, biết điều',
  },
  sensitive: {
    wrongPattern: /hợp lý|khôn ngoan|biết điều/i,
    expectedHint: '"sensitive" = nhạy cảm, dễ bị tổn thương (KHÔNG phải "hợp lý")',
    canonicalMeaningExample: 'nhạy cảm, dễ bị ảnh hưởng',
  },
  sympathetic: {
    wrongPattern: /dễ thương|hòa đồng|đáng yêu|thiện cảm(?!.*cảm thông)/i,
    expectedHint: '"sympathetic" = cảm thông, đồng cảm (KHÔNG phải "dễ thương")',
    canonicalMeaningExample: 'cảm thông, đồng cảm',
  },
  library: {
    wrongPattern: /hiệu sách|nhà sách|tiệm sách/i,
    expectedHint: '"library" = thư viện (KHÔNG phải "hiệu sách")',
    canonicalMeaningExample: 'thư viện',
  },
  fabric: {
    wrongPattern: /nhà máy|xí nghiệp|công xưởng/i,
    expectedHint: '"fabric" = vải, chất liệu vải (KHÔNG phải "nhà máy")',
    canonicalMeaningExample: 'vải, chất liệu vải',
  },
  pretend: {
    wrongPattern: /dự định|có ý định/i,
    expectedHint: '"pretend" = giả vờ, giả bộ (KHÔNG phải "dự định")',
    canonicalMeaningExample: 'giả vờ, giả bộ',
  },
  attend: {
    wrongPattern: /chờ đợi|đợi chờ/i,
    expectedHint: '"attend" = tham dự, có mặt (KHÔNG phải "chờ đợi")',
    canonicalMeaningExample: 'tham dự, có mặt',
  },
  assist: {
    wrongPattern: /(?:^|[,;\s])tham dự(?:[,;\s]|$)/i,
    expectedHint: '"assist" = hỗ trợ, giúp đỡ (KHÔNG phải "tham dự")',
    canonicalMeaningExample: 'hỗ trợ, giúp đỡ',
  },
  economical: {
    wrongPattern: /thuộc về kinh tế|kinh tế học/i,
    expectedHint: '"economical" = tiết kiệm, ít tốn kém (khác "economic" = thuộc kinh tế)',
    canonicalMeaningExample: 'tiết kiệm, ít tốn kém',
  },
  economic: {
    wrongPattern: /^tiết kiệm$/i,
    expectedHint: '"economic" = thuộc về kinh tế (khác "economical" = tiết kiệm)',
    canonicalMeaningExample: 'thuộc về kinh tế',
  },
  disinterested: {
    wrongPattern: /không quan tâm|chán nản|thờ ơ/i,
    expectedHint: '"disinterested" = vô tư, khách quan, không vụ lợi (khác "uninterested")',
    canonicalMeaningExample: 'khách quan, vô tư, không vụ lợi',
  },
  compliment: {
    wrongPattern: /bổ sung|phần bù/i,
    expectedHint: '"compliment" = lời khen, khen ngợi (khác "complement" = bổ sung)',
    canonicalMeaningExample: 'lời khen, khen ngợi',
  },
  complement: {
    wrongPattern: /lời khen|khen ngợi/i,
    expectedHint: '"complement" = bổ sung, làm hoàn thiện (khác "compliment" = lời khen)',
    canonicalMeaningExample: 'bổ sung, làm hoàn thiện nhau',
  },
  stationery: {
    wrongPattern: /đứng yên|bất động|cố định/i,
    expectedHint: '"stationery" = văn phòng phẩm (khác "stationary" = đứng yên)',
    canonicalMeaningExample: 'văn phòng phẩm',
  },
  stationary: {
    wrongPattern: /văn phòng phẩm/i,
    expectedHint: '"stationary" = đứng yên, bất động (khác "stationery" = văn phòng phẩm)',
    canonicalMeaningExample: 'đứng yên, bất động',
  },
  borrow: {
    wrongPattern: /cho mượn|cho vay/i,
    expectedHint: '"borrow" = mượn, vay (KHÔNG phải "cho mượn" = lend)',
    canonicalMeaningExample: 'mượn, vay',
  },
  lend: {
    wrongPattern: /(?:^|[,;\s])đi mượn|(?:^|[,;\s])vay mượn|mượn của/i,
    expectedHint: '"lend" = cho mượn, cho vay (KHÔNG phải "mượn" = borrow)',
    canonicalMeaningExample: 'cho mượn, cho vay',
  },
  imply: {
    wrongPattern: /suy luận|suy ra/i,
    expectedHint: '"imply" = ngụ ý, ám chỉ (người nói); khác "infer" = suy ra (người nghe)',
    canonicalMeaningExample: 'ngụ ý, ám chỉ',
  },
  infer: {
    wrongPattern: /ngụ ý|ám chỉ/i,
    expectedHint: '"infer" = suy ra, suy luận (người nghe); khác "imply" = ngụ ý',
    canonicalMeaningExample: 'suy ra, suy luận',
  },
  principal: {
    wrongPattern: /^nguyên tắc$|^quy tắc$/i,
    expectedHint: '"principal" = hiệu trưởng / chính, chủ yếu / tiền gốc (khác "principle" = nguyên tắc)',
    canonicalMeaningExample: 'hiệu trưởng; chính, chủ yếu',
  },
  principle: {
    wrongPattern: /hiệu trưởng/i,
    expectedHint: '"principle" = nguyên tắc, nguyên lý (khác "principal" = hiệu trưởng)',
    canonicalMeaningExample: 'nguyên tắc, nguyên lý',
  },
};

// 3. Irregular English Forms (for accurate example_sentence containment checks)
export const IRREGULAR_WORD_FORMS: Record<string, string[]> = {
  be: ['am', 'is', 'are', 'was', 'were', 'been', 'being'],
  have: ['has', 'had', 'having'],
  do: ['does', 'did', 'done', 'doing'],
  go: ['goes', 'went', 'gone', 'going'],
  get: ['gets', 'got', 'gotten', 'getting'],
  make: ['makes', 'made', 'making'],
  take: ['takes', 'took', 'taken', 'taking'],
  come: ['comes', 'came', 'coming'],
  see: ['sees', 'saw', 'seen', 'seeing'],
  know: ['knows', 'knew', 'known', 'knowing'],
  give: ['gives', 'gave', 'given', 'giving'],
  find: ['finds', 'found', 'finding'],
  think: ['thinks', 'thought', 'thinking'],
  tell: ['tells', 'told', 'telling'],
  become: ['becomes', 'became', 'becoming'],
  leave: ['leaves', 'left', 'leaving'],
  feel: ['feels', 'felt', 'feeling'],
  put: ['puts', 'putting'],
  bring: ['brings', 'brought', 'bringing'],
  begin: ['begins', 'began', 'begun', 'beginning'],
  keep: ['keeps', 'kept', 'keeping'],
  hold: ['holds', 'held', 'holding'],
  write: ['writes', 'wrote', 'written', 'writing'],
  stand: ['stands', 'stood', 'standing'],
  hear: ['hears', 'heard', 'hearing'],
  let: ['lets', 'letting'],
  mean: ['means', 'meant', 'meaning'],
  set: ['sets', 'setting'],
  meet: ['meets', 'met', 'meeting'],
  run: ['runs', 'ran', 'running'],
  pay: ['pays', 'paid', 'paying'],
  sit: ['sits', 'sat', 'sitting'],
  speak: ['speaks', 'spoke', 'spoken', 'speaking'],
  lie: ['lies', 'lay', 'lain', 'lying'],
  lead: ['leads', 'led', 'leading'],
  read: ['reads', 'reading'],
  grow: ['grows', 'grew', 'grown', 'growing'],
  lose: ['loses', 'lost', 'losing'],
  fall: ['falls', 'fell', 'fallen', 'falling'],
  send: ['sends', 'sent', 'sending'],
  build: ['builds', 'built', 'building'],
  understand: ['understands', 'understood', 'understanding'],
  draw: ['draws', 'drew', 'drawn', 'drawing'],
  break: ['breaks', 'broke', 'broken', 'breaking'],
  spend: ['spends', 'spent', 'spending'],
  cut: ['cuts', 'cutting'],
  rise: ['rises', 'rose', 'risen', 'rising'],
  drive: ['drives', 'drove', 'driven', 'driving'],
  buy: ['buys', 'bought', 'buying'],
  wear: ['wears', 'wore', 'worn', 'wearing'],
  choose: ['chooses', 'chose', 'chosen', 'choosing'],
  eat: ['eats', 'ate', 'eaten', 'eating'],
  drink: ['drinks', 'drank', 'drunk', 'drinking'],
  sleep: ['sleeps', 'slept', 'sleeping'],
  fly: ['flies', 'flew', 'flown', 'flying'],
  forget: ['forgets', 'forgot', 'forgotten', 'forgetting'],
  forgive: ['forgives', 'forgave', 'forgiven', 'forgiving'],
  freeze: ['freezes', 'froze', 'frozen', 'freezing'],
  hide: ['hides', 'hid', 'hidden', 'hiding'],
  hit: ['hits', 'hitting'],
  hurt: ['hurts', 'hurting'],
  lend: ['lends', 'lent', 'lending'],
  light: ['lights', 'lit', 'lighted', 'lighting'],
  ride: ['rides', 'rode', 'ridden', 'riding'],
  ring: ['rings', 'rang', 'rung', 'ringing'],
  sell: ['sells', 'sold', 'selling'],
  shake: ['shakes', 'shook', 'shaken', 'shaking'],
  shine: ['shines', 'shone', 'shining'],
  shoot: ['shoots', 'shot', 'shooting'],
  show: ['shows', 'showed', 'shown', 'showing'],
  shut: ['shuts', 'shutting'],
  sing: ['sings', 'sang', 'sung', 'singing'],
  sink: ['sinks', 'sank', 'sunk', 'sinking'],
  spread: ['spreads', 'spreading'],
  steal: ['steals', 'stole', 'stolen', 'stealing'],
  stick: ['sticks', 'stuck', 'sticking'],
  strike: ['strikes', 'struck', 'striking'],
  swear: ['swears', 'swore', 'sworn', 'swearing'],
  sweep: ['sweeps', 'swept', 'sweeping'],
  swim: ['swims', 'swam', 'swum', 'swimming'],
  swing: ['swings', 'swung', 'swinging'],
  teach: ['teaches', 'taught', 'teaching'],
  tear: ['tears', 'tore', 'torn', 'tearing'],
  throw: ['throws', 'threw', 'thrown', 'throwing'],
  wake: ['wakes', 'woke', 'woken', 'waking'],
  win: ['wins', 'won', 'winning'],
  catch: ['catches', 'caught', 'catching'],
  fight: ['fights', 'fought', 'fighting'],
  seek: ['seeks', 'sought', 'seeking'],
  deal: ['deals', 'dealt', 'dealing'],
  feed: ['feeds', 'fed', 'feeding'],
  bleed: ['bleeds', 'bled', 'bleeding'],
  bend: ['bends', 'bent', 'bending'],
  bind: ['binds', 'bound', 'binding'],
  bite: ['bites', 'bit', 'bitten', 'biting'],
  blow: ['blows', 'blew', 'blown', 'blowing'],
  burn: ['burns', 'burnt', 'burned', 'burning'],
  burst: ['bursts', 'bursting'],
  cast: ['casts', 'casting'],
  cost: ['costs', 'costing'],
  dig: ['digs', 'dug', 'digging'],
  dream: ['dreams', 'dreamt', 'dreamed', 'dreaming'],
  hang: ['hangs', 'hung', 'hanged', 'hanging'],
  lay: ['lays', 'laid', 'laying'],
  lean: ['leans', 'leant', 'leaned', 'leaning'],
  leap: ['leaps', 'leapt', 'leaped', 'leaping'],
  learn: ['learns', 'learnt', 'learned', 'learning'],
  prove: ['proves', 'proved', 'proven', 'proving'],
  quit: ['quits', 'quitting'],
  sew: ['sews', 'sewed', 'sewn', 'sewing'],
  shrink: ['shrinks', 'shrank', 'shrunk', 'shrinking'],
  slide: ['slides', 'slid', 'sliding'],
  smell: ['smells', 'smelt', 'smelled', 'smelling'],
  spell: ['spells', 'spelt', 'spelled', 'spelling'],
  spill: ['spills', 'spilt', 'spilled', 'spilling'],
  spin: ['spins', 'spun', 'spinning'],
  split: ['splits', 'splitting'],
  spoil: ['spoils', 'spoilt', 'spoiled', 'spoiling'],
  spring: ['springs', 'sprang', 'sprung', 'springing'],
  sting: ['stings', 'stung', 'stinging'],
  stink: ['stinks', 'stank', 'stunk', 'stinking'],
  stride: ['strides', 'strode', 'striding'],
  strive: ['strives', 'strove', 'striven', 'striving'],
  swell: ['swells', 'swelled', 'swollen', 'swelling'],
  tread: ['treads', 'trod', 'trodden', 'treading'],
  undergo: ['undergoes', 'underwent', 'undergone', 'undergoing'],
  undertake: ['undertakes', 'undertook', 'undertaken', 'undertaking'],
  withdraw: ['withdraws', 'withdrew', 'withdrawn', 'withdrawing'],
  withstand: ['withstands', 'withstood', 'withstanding'],
  overcome: ['overcomes', 'overcame', 'overcoming'],
  // Irregular plurals & comparatives
  child: ['children'],
  person: ['people', 'persons'],
  man: ['men'],
  woman: ['women'],
  foot: ['feet'],
  tooth: ['teeth'],
  mouse: ['mice'],
  goose: ['geese'],
  leaf: ['leaves'],
  knife: ['knives'],
  wife: ['wives'],
  life: ['lives'],
  shelf: ['shelves'],
  wolf: ['wolves'],
  half: ['halves'],
  calf: ['calves'],
  loaf: ['loaves'],
  thief: ['thieves'],
  crisis: ['crises'],
  analysis: ['analyses'],
  thesis: ['theses'],
  phenomenon: ['phenomena'],
  criterion: ['criteria'],
  datum: ['data'],
  medium: ['media'],
  good: ['better', 'best'],
  bad: ['worse', 'worst'],
  far: ['farther', 'further', 'farthest', 'furthest'],
  little: ['less', 'least'],
  much: ['more', 'most'],
  many: ['more', 'most'],
};

const TEMPLATE_SPAM_PATTERNS: RegExp[] = [
  /^this is (?:a|an|the) [a-z'-]+(?:\s+[a-z'-]+)?\.?$/i,
  /^i (?:really )?like (?:a|an|the|my|this)\s+[a-z'-]+\.?$/i,
  /^we use ["']?[a-z\s'-]+["']? in (?:our )?(?:daily|everyday) life\.?$/i,
  /^the word ["']?[a-z\s'-]+["']? means\b/i,
  /^he knows (?:a lot )?about\b/i,
  /^she knows (?:a lot )?about\b/i,
  /^learning ["']?[a-z\s'-]+["']? is (?:very )?(?:important|useful|helpful)\.?$/i,
  /^you can use ["']?[a-z\s'-]+["']? in a sentence\.?$/i,
  /^everyone needs to know ["']?[a-z\s'-]+["']?\.?$/i,
  /^["']?[a-z\s'-]+["']? is a (?:common|useful|important|good) (?:word|term|phrase)\.?$/i,
  /^in this lesson, we learn\b/i,
  /^it is important to understand (?:the concept of )?[a-z\s'-]+\.?$/i,
  /^understanding ["'][^"']+["'] helps you communicate clearly in english\.?$/i,
];

const LOANWORDS_ALLOWED_IN_VI = new Set([
  'ai', 'api', 'app', 'atm', 'b2b', 'b2c', 'bar', 'bbq', 'blog', 'bluetooth', 'bonus',
  'brand', 'cafe', 'camera', 'camping', 'ceo', 'cfo', 'check-in', 'check-out',
  'chef', 'chip', 'cloud', 'club', 'coach', 'cocktail', 'code', 'combo',
  'computer', 'cookie', 'cookies', 'copy', 'coupon', 'credit', 'cv', 'data',
  'deadline', 'debit', 'demo', 'design', 'dna', 'dollar', 'download', 'email',
  'english', 'espresso', 'euro', 'excel', 'facebook', 'fan', 'feedback', 'file',
  'film', 'fitness', 'flashcard', 'folder', 'format', 'freelance', 'game',
  'garage', 'gas', 'golf', 'google', 'gps', 'grammar', 'gym', 'hacker',
  'hamburger', 'hotel', 'html', 'ielts', 'inbox', 'internet', 'ios', 'ipa',
  'it', 'jazz', 'jeans', 'kpi', 'laptop', 'laser', 'latte', 'level', 'link',
  'livestream', 'lobby', 'lofi', 'logo', 'london', 'mac', 'mail', 'marketing',
  'marathon', 'master', 'media', 'menu', 'metro', 'micro', 'mini', 'mobile',
  'mode', 'model', 'modern', 'monitor', 'motel', 'museum', 'new', 'york',
  'neon', 'net', 'normal', 'offline', 'ok', 'okay', 'online', 'order', 'oxford',
  'paris', 'park', 'partner', 'party', 'pass', 'passport', 'password', 'pasta',
  'pdf', 'percent', 'piano', 'picnic', 'pilot', 'ping', 'pizza', 'plan',
  'podcast', 'poker', 'pop', 'portfolio', 'post', 'poster', 'powerpoint', 'pr',
  'premium', 'printer', 'pro', 'profile', 'project', 'protein', 'quiz', 'radio',
  'ram', 'rap', 'resort', 'review', 'robot', 'rock', 'roi', 'router', 'salad',
  'sale', 'salon', 'sandwich', 'sauna', 'scan', 'scanner', 'score', 'screen',
  'script', 'seo', 'server', 'service', 'set', 'shampoo', 'share', 'shift',
  'ship', 'shock', 'shop', 'shopping', 'show', 'sim', 'size', 'skate', 'ski',
  'slide', 'slogan', 'smart', 'smartphone', 'sms', 'snack', 'sofa', 'software',
  'solo', 'spa', 'spam', 'speaker', 'sport', 'sprint', 'staff', 'standard',
  'start-up', 'startup', 'steak', 'step', 'sticker', 'stock', 'store', 'story',
  'stream', 'stress', 'studio', 'style', 'sushi', 'sweater', 'system', 'tablet',
  'tag', 'target', 'taxi', 'team', 'teamwork', 'tech', 'tennis', 'test', 'text',
  'ticket', 'time', 'tip', 'toeic', 'toefl', 'tokyo', 'tone', 'top', 'tour',
  'track', 'traffic', 'train', 'trend', 'trip', 'tv', 'uk', 'update', 'upload',
  'url', 'us', 'usa', 'usb', 'user', 'vaccine', 'van', 'vegan', 'version',
  'video', 'villa', 'vip', 'visa', 'vitamin', 'vlog', 'vodka', 'vstep', 'web',
  'website', 'wifi', 'wi-fi', 'windows', 'wine', 'word', 'workflow', 'workshop',
  'yoga', 'youtube', 'zero', 'zoom',
  // Additional standard international loanwords & proper terms used verbatim in Vietnamese
  'pin', 'inch', 'inches', 'koala', 'kiwi', 'kayak', 'kale', 'saxophone',
  'singapore', 'brazil', 'achilles', 'tiramisu', 'barista', 'cappuccino',
  'macchiato', 'croissant', 'ramen', 'kimchi', 'tempura', 'tofu', 'brochure',
  'voucher', 'avatar', 'emoji', 'meme', 'selfie', 'pixel', 'modem', 'malware',
  'firewall', 'phishing', 'ransomware', 'vpn', 'ssl', 'https', 'css',
  'javascript', 'python', 'sql', 'git', 'docker', 'linux', 'android', 'iphone',
  'ipad', 'macbook', 'blockchain', 'bitcoin', 'nft', 'fintech', 'webinar',
  'newsletter', 'spreadsheet', 'dashboard', 'hashtag', 'dna', 'rna', 'mri',
  'x-ray', 'radar', 'sonar', 'drone', 'calorie', 'calo', 'kilocalo',
  // Common proper names in example sentences
  'tom', 'john', 'mary', 'anna', 'anna\'s', 'sarah', 'david', 'peter', 'lisa',
  'mike', 'michael', 'emma', 'james', 'alex', 'kate', 'ben', 'mark', 'paul',
  'chris', 'daniel', 'emily', 'jack', 'jane', 'kevin', 'laura', 'lucy', 'maria',
  'olivia', 'robert', 'sam', 'sophia', 'susan', 'tim', 'nam', 'lan', 'minh',
  'linh', 'mai', 'huy', 'khoi', 'vietnam', 'hanoi', 'saigon', 'japan', 'korea',
  'france', 'germany', 'italy', 'spain', 'china', 'australia', 'canada', 'america',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december', 'christmas', 'halloween',
  'earth', 'mars', 'venus', 'saturn', 'jupiter', 'mercury', 'neptune', 'uranus',
  'amazon', 'netflix', 'spotify', 'apple', 'microsoft', 'samsung', 'toyota',
  'honda', 'nike', 'adidas', 'starbucks', 'mcdonald', 'ikea', 'uber', 'grab',
]);

const IPA_SPECIAL_CHARS_RE = /[əɚɪæʃŋʊɔʌθðɝɑʒɛˈˌːɾɒɜɹɫᵻᵿɘʰ\u0329\u032C]/;
const VALID_IPA_CHARS_RE = /^[a-zA-Zəɚɪæʃŋʊɔʌθðɝɑʒɛˈˌːˑɾɒɜɹɫɡɐɨʉɯɤɵœɶɞʋɻɰɬɮɭɲɳɴʙʀɽɸβszʂʐçʝxɣχʁħʕɦjʎʟᵻᵿɘʰʲʷ.͡‿\s\-~()'?,;:\u0300-\u036F]+$/;
const MOJIBAKE_RE = /Ã[\x80-\xBF]|Â[\x80-\xBF]|â€|ï¿½|\uFFFD|<\/?[a-z]+[^>]*>|\?\?\?/;
const VI_DIACRITIC_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasUnbalancedBrackets(str: string): boolean {
  const pairs: Array<[string, string]> = [
    ['(', ')'],
    ['[', ']'],
  ];
  for (const [open, close] of pairs) {
    let depth = 0;
    for (const ch of str) {
      if (ch === open) depth += 1;
      else if (ch === close) depth -= 1;
      if (depth < 0) return true;
    }
    if (depth !== 0) return true;
  }
  return false;
}

function buildInflectionVariants(word: string): string[] {
  const w = word.toLowerCase().trim();
  const forms = new Set<string>([w]);
  if (!w) return [];

  if (IRREGULAR_WORD_FORMS[w]) {
    for (const f of IRREGULAR_WORD_FORMS[w]!) forms.add(f);
  }

  // Regular plural / 3rd-person singular
  forms.add(`${w}s`);
  forms.add(`${w}es`);
  if (w.endsWith('y') && w.length > 2 && !/[aeiou]y$/.test(w)) {
    forms.add(`${w.slice(0, -1)}ies`);
    forms.add(`${w.slice(0, -1)}ied`);
    forms.add(`${w.slice(0, -1)}ier`);
    forms.add(`${w.slice(0, -1)}iest`);
  }
  // Past / participle / continuous / comparative
  if (w.endsWith('e')) {
    forms.add(`${w}d`);
    forms.add(`${w}r`);
    forms.add(`${w}st`);
    if (w.length > 2 && !w.endsWith('ee')) {
      forms.add(`${w.slice(0, -1)}ing`);
    } else {
      forms.add(`${w}ing`);
    }
  } else {
    forms.add(`${w}ed`);
    forms.add(`${w}ing`);
    forms.add(`${w}er`);
    forms.add(`${w}est`);
    // Double final consonant (stop -> stopped/stopping, big -> bigger)
    if (/[aeiou][bcdfglmnprtvz]$/.test(w)) {
      const last = w[w.length - 1]!;
      forms.add(`${w}${last}ed`);
      forms.add(`${w}${last}ing`);
      forms.add(`${w}${last}er`);
      forms.add(`${w}${last}est`);
    }
  }
  // Hyphen / space interchangeability
  if (w.includes('-')) {
    forms.add(w.replace(/-/g, ' '));
    forms.add(w.replace(/-/g, ''));
  }
  return Array.from(forms);
}

/**
 * Checks whether example_sentence genuinely contains front_text (including inflections
 * and separable phrasal verbs like "turn the light off" for "turn off").
 */
export function sentenceContainsTargetWord(
  sentence: string,
  frontText: string
): boolean {
  const s = sentence.replace(/[’‘]/g, "'").toLowerCase();
  const cleanFront = frontText
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/\b(?:sb|sth|someone|something|oneself|one's|someone's)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanFront) return true;

  // Direct substring with word boundaries
  const tokens = cleanFront.split(/\s+/).filter(Boolean);
  if (tokens.length === 1) {
    const variants = buildInflectionVariants(tokens[0]!);
    return variants.some((v) =>
      new RegExp(`(?<![a-z])${escapeRegex(v)}(?![a-z])`, 'i').test(s)
    );
  }

  // Multi-word: allow inflection of the first word (e.g. "give up" -> "gave up", "gave it up")
  const headVariants = buildInflectionVariants(tokens[0]!);
  const tailTokens = tokens.slice(1);

  // 1) Adjacent match with head inflection
  for (const hv of headVariants) {
    const tailPattern = tailTokens.map((t) => escapeRegex(t)).join('[\\s\\-]+');
    const directRe = new RegExp(
      `(?<![a-z])${escapeRegex(hv)}[\\s\\-]+${tailPattern}(?![a-z])`,
      'i'
    );
    if (directRe.test(s)) return true;
  }

  // 2) Separable phrasal verb / idiom (up to 4 intervening words between head and particle)
  if (tokens.length === 2 || tokens.length === 3) {
    const lastToken = tokens[tokens.length - 1]!;
    for (const hv of headVariants) {
      const sepRe = new RegExp(
        `(?<![a-z])${escapeRegex(hv)}\\b(?:[\\w',\\-\\s]{1,36})\\b${escapeRegex(lastToken)}(?![a-z])`,
        'i'
      );
      if (sepRe.test(s)) return true;
    }
  }

  // 3) Check inflecting any last word (compound noun plural: "credit cards", "alarm clocks")
  const lastVariants = buildInflectionVariants(tokens[tokens.length - 1]!);
  const initPattern = tokens
    .slice(0, -1)
    .map((t) => escapeRegex(t))
    .join('[\\s\\-]+');
  for (const lv of lastVariants) {
    const nounPlRe = new RegExp(
      `(?<![a-z])${initPattern}[\\s\\-]+${escapeRegex(lv)}(?![a-z])`,
      'i'
    );
    if (nounPlRe.test(s)) return true;
  }

  return false;
}

/**
 * Detects untranslated English runs inside Vietnamese text (ignoring valid loanwords & proper nouns).
 */
export function findUntranslatedEnglishRuns(
  viText: string,
  frontText?: string
): string[] {
  const cleaned = viText.replace(/\([^)]*\)/g, ' ');
  // Find sequences of pure ASCII letter words (no Vietnamese diacritics)
  const words = cleaned.match(/[A-Za-z][A-Za-z'-]{2,}/g) ?? [];
  const frontLower = (frontText ?? '').toLowerCase().trim();
  const suspicious: string[] = [];

  for (const raw of words) {
    const lower = raw.toLowerCase().replace(/^['-]+|['-]+$/g, '');
    if (lower.length < 3) continue;
    if (LOANWORDS_ALLOWED_IN_VI.has(lower)) continue;
    // Skip Vietnamese words without diacritics that happen to be ASCII-only
    if (
      /^(?:anh|ban|bao|bat|bay|ben|bia|binh|bon|buon|cac|cam|can|cao|cap|cat|cau|cay|cha|chan|chat|chau|che|chi|chia|chieu|chim|chin|cho|chong|chu|chua|chuc|chung|chuyen|con|cong|cua|cuc|cung|cuoc|cuoi|cuon|dao|dat|dau|day|dem|den|deo|dep|dich|diem|dien|dieu|dinh|doan|doc|doi|dong|dua|duc|dung|duoc|duoi|duong|gai|gan|gap|gau|gay|ghet|gia|giai|giam|gian|giao|giay|gio|gioi|giup|goc|goi|gom|gop|gui|hai|han|hang|hanh|hao|hat|hay|hen|het|hien|hieu|hinh|hoa|hoac|hoan|hoat|hoc|hoi|hom|hon|hong|hop|hua|hung|huong|khac|khach|kham|khao|khau|kheo|khi|khien|kho|khoa|khoang|khoe|khoi|khong|khu|khuyen|kia|kiem|kien|kieu|kim|kinh|ky|lai|lam|lan|lang|lanh|lao|lap|lat|lau|lay|len|leo|lien|lieu|linh|loai|loan|loc|loi|lon|long|lop|lua|luat|luc|lui|luon|luong|luot|luu|mac|mai|man|mang|manh|mat|mau|may|mem|men|met|mien|mieng|minh|moi|mon|mong|mot|mua|muc|mui|mun|muon|muoi|muot|nam|nan|nang|nao|nap|nau|nay|nem|nen|neo|net|neu|ngai|ngam|ngan|ngang|ngao|ngay|nghe|nghi|nghia|ngo|ngoa|ngoai|ngoc|ngoi|ngon|ngot|ngu|nguoi|nguon|nguyen|nha|nhac|nhai|nham|nhan|nhanh|nhao|nhap|nhat|nhau|nhay|nhe|nhieu|nhin|nho|nhom|nhon|nhu|nhung|niem|nien|nin|noi|non|nong|not|nua|nui|nuoc|nuoi|nuot|oai|oan|ong|pha|phai|pham|phan|phap|phat|phe|phep|phi|phia|phien|phim|pho|phong|phu|phuc|phung|phut|qua|quai|quan|quang|quanh|quay|que|quen|quet|qui|quoc|quy|quyen|quyet|ran|rang|ranh|rao|rap|rat|rau|ray|ren|reo|ret|rieng|roi|rom|ron|rong|rot|rua|run|rung|ruoi|ruot|ruou|rut|sac|sach|sai|sam|san|sang|sao|sap|sat|sau|say|sen|seo|set|sieu|sinh|soa|soan|soat|soc|soi|son|song|sot|sua|suc|sui|sum|sun|sung|suoi|suon|suot|suy|tac|tach|tai|tam|tan|tang|tanh|tao|tap|tat|tau|tay|tem|ten|teo|tet|tha|thac|thai|tham|than|thang|thanh|thao|thap|that|thau|thay|the|them|then|theo|thep|thi|thich|thien|thiep|thiet|thieu|thinh|thit|tho|thoa|thoai|thoang|thoat|thoi|thon|thong|thu|thua|thuan|thuat|thuc|thue|thui|thun|thung|thuoc|thuong|thuy|thuyen|tia|tich|tiec|tiem|tien|tieng|tiep|tiet|tieu|tim|tin|tinh|toa|toan|toc|toi|tom|ton|tong|tot|tra|trac|trai|tram|tran|trang|tranh|trao|trat|trau|tre|treo|tri|trich|trien|trieu|trinh|tro|troi|tron|trong|tru|trua|truc|trung|truoc|truong|truyen|tua|tuan|tuc|tui|tum|tun|tung|tuoi|tuong|tuot|tuy|tuyen|tuyet|uoc|uon|uong|uop|uot|vai|van|vang|vanh|vao|vat|vay|ven|veo|vet|via|vich|vien|viet|vinh|vit|voan|voc|voi|vom|von|vong|vot|vua|vui|vun|vung|vuon|vuot|vut|xac|xach|xai|xam|xan|xang|xanh|xao|xap|xat|xau|xay|xem|xen|xeo|xep|xet|xich|xien|xiet|xin|xinh|xoa|xoan|xoay|xoc|xoi|xom|xon|xong|xot|xua|xuan|xuat|xuc|xui|xum|xung|xuoi|xuong|xuyen|yen|yeu)$/i.test(
        lower
      )
    ) {
      continue;
    }
    if (frontLower && lower === frontLower) {
      suspicious.push(raw);
      continue;
    }
    // Common clearly English words (4+ chars, or 3-char English function words)
    if (
      /^(?:the|and|for|with|from|that|this|have|has|had|was|were|are|not|but|you|your|she|his|her|they|them|their|will|would|could|should|into|about|which|when|where|what|very|more|some|such|than|then|also|just|only|over|make|made|take|took|give|gave|used|using|means|meaning|example|sentence|definition|word|verb|noun|adjective|adverb|something|someone|someone's|people|person|thing|things|place|places|state|action|process|quality|relating|having|being|without|within|through|between|during|before|after|under|above|against|because|although|however|therefore|always|never|often|usually|sometimes)$/i.test(
        lower
      )
    ) {
      suspicious.push(raw);
    }
  }

  // Also flag consecutive multi-word English phrases (3+ ASCII non-Vietnamese words in a row)
  const phraseMatches =
    cleaned.match(/\b([A-Za-z]{2,}\s+){2,}[A-Za-z]{2,}\b/g) ?? [];
  for (const phrase of phraseMatches) {
    const tokens = phrase.trim().toLowerCase().split(/\s+/);
    const nonLoan = tokens.filter((t) => !LOANWORDS_ALLOWED_IN_VI.has(t));
    if (nonLoan.length >= 3) {
      // Check if none of them look like Vietnamese
      const clearlyEnglishCount = nonLoan.filter((t) =>
        /[fwzj]|tion$|ment$|ness$|able$|ible$|ing$|ed$|ly$|ous$|ive$|ance$|ence$|ity$|ship$|the|and|for|with|from|that|this|into|about|which|your|they|have|will|make|take|give|used|something|someone/i.test(
          t
        )
      ).length;
      if (clearlyEnglishCount >= 2) {
        suspicious.push(phrase.trim());
      }
    }
  }

  return Array.from(new Set(suspicious));
}

export function normalizeCanonicalPos(
  rawPos: string | null | undefined,
  frontText: string
): PartOfSpeech | null {
  if (!rawPos) return null;
  const cleaned = rawPos.trim().toLowerCase().replace(/\s+/g, '_');
  if (CANONICAL_POS_SET.has(cleaned)) {
    return cleaned as PartOfSpeech;
  }
  return normalizePartOfSpeechTag(rawPos, frontText);
}

/**
 * Full 12-criteria quality validation for a single flashcard (reusable in audit scripts AND import UI).
 */
export function validateFlashcardQuality(
  card: CardAuditInput,
  deckContext?: DeckContextInput,
  dictEntry?: DictCacheEntry | null
): CardQualityIssue[] {
  const issues: CardQualityIssue[] = [];

  const rawFront = card.front_text ?? '';
  const rawBack = card.back_text ?? '';
  const front = rawFront.trim();
  const back = rawBack.trim();
  const frontLower = front.toLowerCase();
  const posRaw = (card.part_of_speech ?? '').trim();
  const ipaRaw = (card.ipa ?? '').trim();
  const exEn = (card.example_sentence ?? '').trim();
  const exVi = (card.example_translation ?? '').trim();
  const usageNote = (card.usage_note ?? '').trim();
  const synonyms = Array.isArray(card.synonyms) ? card.synonyms : [];

  // ── Rule 1: Integrity & Encoding ──
  if (!front) {
    issues.push({
      code: 'EMPTY_FRONT',
      ruleGroup: 1,
      severity: 'CRITICAL',
      field: 'front_text',
      message: 'front_text bị rỗng hoặc chỉ chứa khoảng trắng',
    });
  }
  if (!back) {
    issues.push({
      code: 'EMPTY_BACK',
      ruleGroup: 1,
      severity: 'CRITICAL',
      field: 'back_text',
      message: 'back_text bị rỗng hoặc chỉ chứa khoảng trắng',
    });
  }

  const textFields: Array<[CardQualityIssue['field'], string]> = [
    ['front_text', rawFront],
    ['back_text', rawBack],
    ['ipa', ipaRaw],
    ['example_sentence', exEn],
    ['example_translation', exVi],
    ['usage_note', usageNote],
  ];
  for (const [field, val] of textFields) {
    if (!val) continue;
    if (MOJIBAKE_RE.test(val)) {
      issues.push({
        code: 'ENCODING_OR_HTML_GARBAGE',
        ruleGroup: 1,
        severity: 'CRITICAL',
        field,
        message: `${field} chứa ký tự lỗi mã hóa, thẻ HTML hoặc "???"`,
      });
    }
    if (hasUnbalancedBrackets(val)) {
      issues.push({
        code: 'UNBALANCED_BRACKETS',
        ruleGroup: 1,
        severity: 'MEDIUM',
        field,
        message: `${field} chứa dấu ngoặc mở/đóng không khớp`,
      });
    }
  }

  // ── Rule 2: front_text Spelling & Formatting ──
  if (front) {
    if (rawFront !== front || /\s{2,}/.test(front)) {
      issues.push({
        code: 'FRONT_WHITESPACE',
        ruleGroup: 2,
        severity: 'HIGH',
        field: 'front_text',
        message: 'front_text thừa khoảng trắng đầu/cuối hoặc khoảng trắng kép',
      });
    }
    if (/[.,;:!?]$/.test(front) && !/^(?:mr\.|mrs\.|ms\.|dr\.|etc\.|e\.g\.|i\.e\.|a\.m\.|p\.m\.|u\.s\.|u\.k\.)$/i.test(front)) {
      issues.push({
        code: 'FRONT_TRAILING_PUNCT',
        ruleGroup: 2,
        severity: 'MEDIUM',
        field: 'front_text',
        message: `front_text có dấu câu thừa ở cuối: "${front}"`,
      });
    }
    if (VI_DIACRITIC_RE.test(front)) {
      issues.push({
        code: 'FRONT_HAS_VIETNAMESE',
        ruleGroup: 2,
        severity: 'CRITICAL',
        field: 'front_text',
        message: `front_text chứa ký tự tiếng Việt: "${front}"`,
      });
    }
  }

  // ── Rule 3: back_text Translation Quality, Polysemy & False Friends ──
  if (back) {
    if (frontLower && back.toLowerCase() === frontLower) {
      issues.push({
        code: 'BACK_EQUALS_FRONT',
        ruleGroup: 3,
        severity: 'CRITICAL',
        field: 'back_text',
        message: 'back_text lặp y nguyên front_text chưa dịch sang tiếng Việt',
      });
    }

    const untranslatedBack = findUntranslatedEnglishRuns(back, front);
    if (untranslatedBack.length > 0) {
      issues.push({
        code: 'BACK_UNTRANSLATED_EN',
        ruleGroup: 3,
        severity: 'HIGH',
        field: 'back_text',
        message: `back_text còn sót tiếng Anh chưa dịch: ${untranslatedBack.slice(0, 3).join(', ')}`,
      });
    }

    if (back.length <= 1) {
      issues.push({
        code: 'BACK_TOO_SHORT',
        ruleGroup: 3,
        severity: 'CRITICAL',
        field: 'back_text',
        message: `back_text quá ngắn/cụt nghĩa: "${back}"`,
      });
    }

    if (/^(?:xem\s+[a-z]{3,}(?:\s+[a-z]{3,})?$|nt\b|x\.\s*[a-z]{3,}$)/i.test(back) && !VI_DIACRITIC_RE.test(back.replace(/^xem\s+/i, ''))) {
      issues.push({
        code: 'BACK_DICTIONARY_STUB',
        ruleGroup: 3,
        severity: 'CRITICAL',
        field: 'back_text',
        message: `back_text là tham chiếu từ điển cụt ("${back}") chưa ghi nghĩa thật`,
      });
    }

    // False Friends check
    const ffRule = FALSE_FRIEND_RULES[frontLower];
    if (ffRule && ffRule.wrongPattern.test(back)) {
      issues.push({
        code: 'FALSE_FRIEND_MISTRANSLATION',
        ruleGroup: 3,
        severity: 'CRITICAL',
        field: 'back_text',
        message: `Bẫy False Friend: ${ffRule.expectedHint}`,
      });
    }

    // Polysemy Deck Context check
    const polyRules = POLYSEMY_CONTEXT_RULES[frontLower];
    const deckText = `${deckContext?.slug ?? ''} ${deckContext?.title ?? ''} ${deckContext?.topic ?? ''}`;
    if (polyRules && deckText.trim()) {
      for (const rule of polyRules) {
        if (rule.deckPattern.test(deckText)) {
          if (rule.forbiddenViPattern?.test(back)) {
            issues.push({
              code: 'POLYSEMY_WRONG_CONTEXT',
              ruleGroup: 3,
              severity: 'CRITICAL',
              field: 'back_text',
              message: `Bẫy đa nghĩa lệch chủ đề Deck: ${rule.hint} (hiện tại: "${back}")`,
            });
          } else if (!rule.expectedViPattern.test(back)) {
            issues.push({
              code: 'POLYSEMY_REVIEW_CONTEXT',
              ruleGroup: 3,
              severity: 'HIGH',
              field: 'back_text',
              message: `Cần kiểm tra ngữ cảnh đa nghĩa: ${rule.hint} (hiện tại: "${back}")`,
            });
          }
        }
      }
    }
  }

  // ── Rule 4: Part of Speech Normalization & Alignment ──
  if (!posRaw) {
    issues.push({
      code: 'MISSING_POS',
      ruleGroup: 4,
      severity: 'HIGH',
      field: 'part_of_speech',
      message: 'Thiếu nhãn từ loại (part_of_speech)',
    });
  } else {
    const normalizedPos = normalizeCanonicalPos(posRaw, front);
    if (!CANONICAL_POS_SET.has(posRaw)) {
      issues.push({
        code: 'NON_CANONICAL_POS',
        ruleGroup: 4,
        severity: 'HIGH',
        field: 'part_of_speech',
        message: `part_of_speech "${posRaw}" chưa đúng chuẩn (${normalizedPos ?? 'không xác định'})`,
      });
    }

    // Cross-check with Vietnamese meaning & multi-word phrasal pattern
    if (front && back) {
      const inferred = inferPartOfSpeechFromCard({
        frontText: front,
        backText: back,
        partOfSpeech: posRaw,
        exampleSentence: exEn,
      });
      if (normalizedPos && inferred !== normalizedPos) {
        const phraseGroup = new Set([
          'phrase',
          'collocation',
          'idiom',
          'phrasal_verb',
          'preposition',
          'conjunction',
          'determiner',
        ]);
        const bothPhraseLike =
          phraseGroup.has(normalizedPos) && phraseGroup.has(inferred);
        // inferPartOfSpeechFromCard falls back to 'adjective' for concrete Vietnamese nouns without "sự/cái/con"
        // or predicts 'verb' for adjectives whose meaning contains a verb phrase ("thuộc về...", "mặc thường ngày...")
        const nounAdjectiveFalseAlarm =
          normalizedPos === 'noun' && inferred === 'adjective';
        const nounMorphologyGuard =
          normalizedPos === 'noun' &&
          /(?:tion|sion|ment|ness|ity|ship|ance|ence|ism|ist|dom|hood|ery|ary|ory|ure|age)$/.test(frontLower);
        const adverbMorphologyGuard =
          normalizedPos === 'adverb' && frontLower.endsWith('ly');
        const adjVerbFalseAlarm =
          normalizedPos === 'adjective' &&
          inferred === 'verb' &&
          /(?:al|ic|ive|ous|ful|less|able|ible|ary|ory|ent|ant|ed|ing)$/.test(frontLower);
        const dictSupportsCurrent =
          Boolean(dictEntry?.found) &&
          Boolean(dictEntry?.partsOfSpeech.includes(normalizedPos));

        if (
          !bothPhraseLike &&
          !nounAdjectiveFalseAlarm &&
          !nounMorphologyGuard &&
          !adverbMorphologyGuard &&
          !adjVerbFalseAlarm &&
          !dictSupportsCurrent
        ) {
          issues.push({
            code: 'POS_MEANING_MISMATCH',
            ruleGroup: 4,
            severity: 'HIGH',
            field: 'part_of_speech',
            message: `Từ loại "${posRaw}" có dấu hiệu lệch nghĩa "${back}" (gợi ý: ${inferred})`,
          });
        }
      }
    }
  }

  // ── Rule 5: IPA US-Standard Check ──
  if (!ipaRaw) {
    issues.push({
      code: 'MISSING_IPA',
      ruleGroup: 5,
      severity: 'HIGH',
      field: 'ipa',
      message: 'Thiếu phiên âm IPA',
    });
  } else {
    if (!ipaRaw.startsWith('/') || !ipaRaw.endsWith('/')) {
      issues.push({
        code: 'IPA_MISSING_SLASHES',
        ruleGroup: 5,
        severity: 'MEDIUM',
        field: 'ipa',
        message: `IPA thiếu dấu bọc /.../: "${ipaRaw}"`,
      });
    }
    if (/\/\//.test(ipaRaw)) {
      issues.push({
        code: 'IPA_DOUBLE_SLASH',
        ruleGroup: 5,
        severity: 'MEDIUM',
        field: 'ipa',
        message: `IPA bị lặp dấu gạch chéo //: "${ipaRaw}"`,
      });
    }
    if (/^\/\[.*\]\/$/.test(ipaRaw) || /[\[\]]/.test(ipaRaw)) {
      issues.push({
        code: 'IPA_NESTED_BRACKETS',
        ruleGroup: 5,
        severity: 'MEDIUM',
        field: 'ipa',
        message: `IPA bị lồng ngoặc vuông [ ]: "${ipaRaw}"`,
      });
    }
    const innerIpa = ipaRaw.replace(/^\/+|\/+$/g, '').trim();
    if (!innerIpa) {
      issues.push({
        code: 'EMPTY_IPA',
        ruleGroup: 5,
        severity: 'HIGH',
        field: 'ipa',
        message: 'IPA rỗng bên trong dấu /.../',
      });
    } else {
      if (!VALID_IPA_CHARS_RE.test(innerIpa)) {
        issues.push({
          code: 'IPA_INVALID_CHARS',
          ruleGroup: 5,
          severity: 'HIGH',
          field: 'ipa',
          message: `IPA chứa ký tự không hợp lệ: "${ipaRaw}"`,
        });
      }
      // Fake IPA check: multi-syllable or >= 5-letter word whose IPA is literally identical to front_text without any IPA symbols
      const plainInner = innerIpa.replace(/[ˈˌ.\s-]/g, '').toLowerCase();
      if (
        front.length >= 5 &&
        !IPA_SPECIAL_CHARS_RE.test(innerIpa) &&
        plainInner === frontLower.replace(/\s+/g, '')
      ) {
        issues.push({
          code: 'IPA_FAKE_RESPELLING',
          ruleGroup: 5,
          severity: 'HIGH',
          field: 'ipa',
          message: `IPA giả (chép nguyên mặt chữ không có ký tự IPA): "${ipaRaw}"`,
        });
      }
    }
  }

  // ── Rule 6: Example Sentence Quality ──
  if (!exEn) {
    issues.push({
      code: 'MISSING_EXAMPLE_EN',
      ruleGroup: 6,
      severity: 'HIGH',
      field: 'example_sentence',
      message: 'Thiếu câu ví dụ tiếng Anh (example_sentence)',
    });
  } else {
    if (!/^[A-Z"“'(\d]/.test(exEn)) {
      issues.push({
        code: 'EXAMPLE_EN_NO_CAPITAL',
        ruleGroup: 6,
        severity: 'LOW',
        field: 'example_sentence',
        message: 'example_sentence không viết hoa chữ cái đầu câu',
      });
    }
    if (!/[.!?]["”']?$/.test(exEn)) {
      issues.push({
        code: 'EXAMPLE_EN_NO_END_PUNCT',
        ruleGroup: 6,
        severity: 'LOW',
        field: 'example_sentence',
        message: 'example_sentence thiếu dấu kết câu (. ! ?)',
      });
    }
    if (front && !sentenceContainsTargetWord(exEn, front)) {
      issues.push({
        code: 'EXAMPLE_EN_MISSING_WORD',
        ruleGroup: 6,
        severity: 'HIGH',
        field: 'example_sentence',
        message: `example_sentence không chứa từ khóa "${front}" (kể cả dạng chia)`,
      });
    }
    if (TEMPLATE_SPAM_PATTERNS.some((re) => re.test(exEn))) {
      issues.push({
        code: 'EXAMPLE_EN_TEMPLATE_SPAM',
        ruleGroup: 6,
        severity: 'HIGH',
        field: 'example_sentence',
        message: `example_sentence có dấu hiệu câu mẫu máy móc: "${exEn}"`,
      });
    }
  }

  // ── Rule 7: Example Translation Quality ──
  if (!exVi) {
    issues.push({
      code: 'MISSING_EXAMPLE_VI',
      ruleGroup: 7,
      severity: 'HIGH',
      field: 'example_translation',
      message: 'Thiếu bản dịch tiếng Việt của câu ví dụ (example_translation)',
    });
  } else {
    if (/^Hiểu rõ từ\s+"[^"]+"/i.test(exVi)) {
      issues.push({
        code: 'EXAMPLE_VI_TEMPLATE_SPAM',
        ruleGroup: 7,
        severity: 'HIGH',
        field: 'example_translation',
        message: 'example_translation là bản dịch mẫu máy móc ("Hiểu rõ từ ...")',
      });
    }
    if (exEn && exVi.toLowerCase() === exEn.toLowerCase()) {
      issues.push({
        code: 'EXAMPLE_VI_UNTRANSLATED',
        ruleGroup: 7,
        severity: 'CRITICAL',
        field: 'example_translation',
        message: 'example_translation lặp y nguyên câu tiếng Anh chưa dịch',
      });
    } else {
      const untranslatedEx = findUntranslatedEnglishRuns(exVi, front);
      if (untranslatedEx.length > 0) {
        issues.push({
          code: 'EXAMPLE_VI_HAS_ENGLISH',
          ruleGroup: 7,
          severity: 'HIGH',
          field: 'example_translation',
          message: `example_translation còn sót tiếng Anh: ${untranslatedEx.slice(0, 3).join(', ')}`,
        });
      }
      if (exEn) {
        const ratio = exVi.length / Math.max(1, exEn.length);
        if (exEn.length >= 25 && (ratio < 0.42 || ratio > 2.6)) {
          issues.push({
            code: 'EXAMPLE_VI_LENGTH_ANOMALY',
            ruleGroup: 7,
            severity: 'MEDIUM',
            field: 'example_translation',
            message: `Độ dài example_translation lệch bất thường so với câu gốc (tỷ lệ ${ratio.toFixed(2)}x)`,
          });
        }
      }
    }
  }

  // ── Rule 8: Synonyms Quality ──
  if (synonyms.length > 0) {
    const seen = new Set<string>();
    for (const rawSyn of synonyms) {
      const syn = (rawSyn ?? '').trim();
      if (!syn) {
        issues.push({
          code: 'SYNONYM_EMPTY_ITEM',
          ruleGroup: 8,
          severity: 'MEDIUM',
          field: 'synonyms',
          message: 'Mảng synonyms chứa phần tử rỗng',
        });
        break;
      }
      if (syn.includes(',') || syn.includes(';')) {
        issues.push({
          code: 'SYNONYM_COMMA_JOINED',
          ruleGroup: 8,
          severity: 'MEDIUM',
          field: 'synonyms',
          message: `Phần tử synonyms bị gộp nhiều từ bởi dấu phẩy: "${syn}"`,
        });
      }
      if (VI_DIACRITIC_RE.test(syn)) {
        issues.push({
          code: 'SYNONYM_HAS_VIETNAMESE',
          ruleGroup: 8,
          severity: 'MEDIUM',
          field: 'synonyms',
          message: `synonyms chứa từ tiếng Việt: "${syn}"`,
        });
      }
      const synLower = syn.toLowerCase();
      if (frontLower && synLower === frontLower) {
        issues.push({
          code: 'SYNONYM_CONTAINS_SELF',
          ruleGroup: 8,
          severity: 'MEDIUM',
          field: 'synonyms',
          message: `synonyms chứa chính front_text "${front}"`,
        });
      }
      if (seen.has(synLower)) {
        issues.push({
          code: 'SYNONYM_DUPLICATE',
          ruleGroup: 8,
          severity: 'MEDIUM',
          field: 'synonyms',
          message: `synonyms bị trùng lặp phần tử "${syn}"`,
        });
      }
      seen.add(synLower);
    }
  }

  // ── Rule 9: Usage Note Quality ──
  if (usageNote) {
    if (usageNote.length < 6 || /[,;:\-–(]$/.test(usageNote)) {
      issues.push({
        code: 'USAGE_NOTE_TRUNCATED',
        ruleGroup: 9,
        severity: 'LOW',
        field: 'usage_note',
        message: `usage_note có dấu hiệu bị cắt cụt: "${usageNote}"`,
      });
    }
  }

  // ── Optional Dictionary Reference Cross-Check (from reports/dict-cache.json) ──
  if (dictEntry && dictEntry.found && front && !front.includes(' ')) {
    const normalizedPos = normalizeCanonicalPos(posRaw, front);
    const isModalVerb = ['would', 'could', 'should', 'might', 'must', 'shall', 'ought'].includes(frontLower);
    const isParticipialAdj =
      normalizedPos === 'adjective' &&
      /(?:ed|ing)$/.test(frontLower) &&
      dictEntry.partsOfSpeech.includes('verb');

    if (
      normalizedPos &&
      !isModalVerb &&
      !isParticipialAdj &&
      dictEntry.partsOfSpeech.length > 0 &&
      ['noun', 'verb', 'adjective', 'adverb', 'preposition', 'conjunction', 'pronoun', 'interjection'].includes(
        normalizedPos
      ) &&
      !dictEntry.partsOfSpeech.includes(normalizedPos)
    ) {
      issues.push({
        code: 'DICT_POS_CONFLICT',
        ruleGroup: 4,
        severity: 'HIGH',
        field: 'part_of_speech',
        message: `Từ điển mở ghi nhận từ loại [${dictEntry.partsOfSpeech.join(', ')}], khác với "${normalizedPos}"`,
      });
    }
  }

  return issues;
}

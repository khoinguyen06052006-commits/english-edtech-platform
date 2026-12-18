export type NumbersCategoryId =
  | 'teen_ty'
  | 'large_currency'
  | 'fractions_decimals'
  | 'years_time'
  | 'phone_order'
  | 'dates_uk_us';

export type NumbersModeFilter = 'mixed' | NumbersCategoryId;
export type ListeningAccent = 'en-GB' | 'en-US';

export interface NumbersChallenge {
  id: string;
  category: NumbersCategoryId;
  categoryLabelVi: string;
  spokenText: string;
  expectedAnswer: string;
  acceptedAnswers: string[];
  formatHintVi: string;
  placeholder: string;
  tipVi: string;
}

export interface CharDiffToken {
  char: string;
  status: 'match' | 'mismatch' | 'extra' | 'missing';
}

export interface NumbersGradeResult {
  isCorrect: boolean;
  normalizedUser: string;
  normalizedExpected: string;
  charDiff: CharDiffToken[];
}

export const NUMBERS_CATEGORY_META: Record<
  NumbersCategoryId,
  { labelVi: string; shortLabel: string; emoji: string; descVi: string }
> = {
  teen_ty: {
    labelVi: 'Cặp dễ nhầm (-teen vs -ty)',
    shortLabel: '-teen / -ty',
    emoji: '🎯',
    descVi: '13/30, 14/40, 15/50, 16/60, 17/70, 18/80, 19/90',
  },
  large_currency: {
    labelVi: 'Số lớn & Tiền tệ',
    shortLabel: 'Tiền tệ & Số lớn',
    emoji: '💰',
    descVi: '1,250,000 · $48.75 · £120.50 · 3.4 million',
  },
  fractions_decimals: {
    labelVi: 'Phân số, Thập phân & %',
    shortLabel: 'Phân số & %',
    emoji: '📐',
    descVi: '3/4 · 2/5 · 0.5% · 12.75% · 3.14',
  },
  years_time: {
    labelVi: 'Năm & Thời gian',
    shortLabel: 'Năm & Giờ',
    emoji: '🕒',
    descVi: '1908 vs 2018 · quarter past eight · half past two',
  },
  phone_order: {
    labelVi: 'Số điện thoại & Mã đơn',
    shortLabel: 'SĐT & Mã đơn',
    emoji: '📞',
    descVi: 'double seven · oh / zero · mã chữ + số',
  },
  dates_uk_us: {
    labelVi: 'Ngày tháng (UK vs US)',
    shortLabel: 'Ngày UK / US',
    emoji: '📅',
    descVi: 'UK: DD/MM/YYYY vs US: MM/DD/YYYY',
  },
};

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Category 1: -teen vs -ty
// ─────────────────────────────────────────────────────────────────────────────

const TEEN_TY_BANK: ReadonlyArray<{ num: string; spoken: string; pairHint: string }> = [
  { num: '13', spoken: 'thirteen', pairHint: 'Nhấn âm 2: thir-TEEN (/ˌθɜːˈtiːn/) khác với THIR-ty (30).' },
  { num: '30', spoken: 'thirty', pairHint: 'Nhấn âm 1: THIR-ty (/ˈθɜːti/), đuôi ngắn hơn thirteen (13).' },
  { num: '14', spoken: 'fourteen', pairHint: 'Nhấn âm 2: four-TEEN khác với FOR-ty (40).' },
  { num: '40', spoken: 'forty', pairHint: 'Nhấn âm 1: FOR-ty, ngắn gọn hơn fourteen (14).' },
  { num: '15', spoken: 'fifteen', pairHint: 'Nhấn âm 2: fif-TEEN khác với FIF-ty (50).' },
  { num: '50', spoken: 'fifty', pairHint: 'Nhấn âm 1: FIF-ty, đuôi ngắn hơn fifteen (15).' },
  { num: '16', spoken: 'sixteen', pairHint: 'Nhấn âm 2: six-TEEN khác với SIX-ty (60).' },
  { num: '60', spoken: 'sixty', pairHint: 'Nhấn âm 1: SIX-ty, ngắn hơn sixteen (16).' },
  { num: '17', spoken: 'seventeen', pairHint: 'Nhấn âm 3: seven-TEEN khác với SEV-en-ty (70).' },
  { num: '70', spoken: 'seventy', pairHint: 'Nhấn âm 1: SEV-en-ty.' },
  { num: '18', spoken: 'eighteen', pairHint: 'Nhấn âm 2: eigh-TEEN khác với EIGH-ty (80).' },
  { num: '80', spoken: 'eighty', pairHint: 'Nhấn âm 1: EIGH-ty (giọng Mỹ có thể lướt âm /t/ thành "ây-đi").' },
  { num: '19', spoken: 'nineteen', pairHint: 'Nhấn âm 2: nine-TEEN khác với NINE-ty (90).' },
  { num: '90', spoken: 'ninety', pairHint: 'Nhấn âm 1: NINE-ty.' },
];

function generateTeenTy(): NumbersChallenge {
  const item = pick(TEEN_TY_BANK);
  return {
    id: makeId('tt'),
    category: 'teen_ty',
    categoryLabelVi: NUMBERS_CATEGORY_META.teen_ty.labelVi,
    spokenText: item.spoken,
    expectedAnswer: item.num,
    acceptedAnswers: [item.num],
    formatHintVi: 'Gõ chính xác con số 2 chữ số (vd: 15 hoặc 50)',
    placeholder: 'vd: 15',
    tipVi: item.pairHint,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Category 2: Large Numbers & Currency
// ─────────────────────────────────────────────────────────────────────────────

const LARGE_CURRENCY_BANK: ReadonlyArray<{
  spoken: string;
  expected: string;
  accepted: string[];
  formatHint: string;
  placeholder: string;
  tip: string;
}> = [
  {
    spoken: 'one million, two hundred and fifty thousand',
    expected: '1,250,000',
    accepted: ['1250000', '1,250,000'],
    formatHint: 'Nhập số đầy đủ (có hoặc không có dấu phẩy đều được)',
    placeholder: 'vd: 1,250,000',
    tip: '1 million = 1,000,000 + 250 thousand = 1,250,000.',
  },
  {
    spoken: 'three million, four hundred thousand',
    expected: '3,400,000',
    accepted: ['3400000', '3,400,000'],
    formatHint: 'Nhập số đầy đủ (vd: 3400000)',
    placeholder: 'vd: 3,400,000',
    tip: '3 million + 400 thousand = 3,400,000.',
  },
  {
    spoken: 'forty-eight dollars and seventy-five cents',
    expected: '$48.75',
    accepted: ['$48.75', '48.75'],
    formatHint: 'Nhập số tiền đô-la (vd: $48.75)',
    placeholder: 'vd: $48.75',
    tip: 'dollars + cents tương ứng phần nguyên và 2 số thập phân sau dấu chấm.',
  },
  {
    spoken: 'one hundred and twenty pounds fifty',
    expected: '£120.50',
    accepted: ['£120.50', '£120.5', '120.50', '120.5'],
    formatHint: 'Nhập số tiền bảng Anh (vd: £120.50 hoặc 120.50)',
    placeholder: 'vd: £120.50',
    tip: 'Người Anh thường đọc tắt "pounds fifty" thay vì "pounds and fifty pence".',
  },
  {
    spoken: 'three point four million',
    expected: '3.4 million',
    accepted: ['3.4 million', '3.4m', '3400000', '3,400,000'],
    formatHint: 'Nhập dạng "3.4 million" hoặc "3400000"',
    placeholder: 'vd: 3.4 million',
    tip: '3.4 million = 3,400,000 (chữ số 4 nằm ở hàng trăm nghìn).',
  },
  {
    spoken: 'seven hundred and eighty-five thousand',
    expected: '785,000',
    accepted: ['785000', '785,000'],
    formatHint: 'Nhập con số đầy đủ (vd: 785000)',
    placeholder: 'vd: 785,000',
    tip: 'Nghe kỹ cụm "hundred" đi kèm "thousand" = 785,000.',
  },
  {
    spoken: 'nineteen dollars and ninety-nine cents',
    expected: '$19.99',
    accepted: ['$19.99', '19.99'],
    formatHint: 'Nhập số tiền đô-la (vd: $19.99)',
    placeholder: 'vd: $19.99',
    tip: 'Phân biệt nineteen ($19) và ninety ($90) khi nghe giá bán lẻ!',
  },
  {
    spoken: 'two hundred and sixty-five pounds twenty-five',
    expected: '£265.25',
    accepted: ['£265.25', '265.25'],
    formatHint: 'Nhập số tiền bảng Anh (vd: £265.25 hoặc 265.25)',
    placeholder: 'vd: £265.25',
    tip: '265 pounds 25 pence = £265.25.',
  },
  {
    spoken: 'six point two five billion',
    expected: '6.25 billion',
    accepted: ['6.25 billion', '6.25b'],
    formatHint: 'Nhập dạng "6.25 billion" hoặc "6.25b"',
    placeholder: 'vd: 6.25 billion',
    tip: 'Sau dấu "point", từng chữ số được đọc riêng: "two five" = .25.',
  },
  {
    spoken: 'ninety-four thousand, six hundred and twenty',
    expected: '94,620',
    accepted: ['94620', '94,620'],
    formatHint: 'Nhập số đầy đủ (vd: 94620)',
    placeholder: 'vd: 94,620',
    tip: 'Tách nghe theo từng cụm 3 chữ số: 94 nghìn + 620.',
  },
];

function generateLargeCurrency(): NumbersChallenge {
  const item = pick(LARGE_CURRENCY_BANK);
  return {
    id: makeId('lc'),
    category: 'large_currency',
    categoryLabelVi: NUMBERS_CATEGORY_META.large_currency.labelVi,
    spokenText: item.spoken,
    expectedAnswer: item.expected,
    acceptedAnswers: item.accepted,
    formatHintVi: item.formatHint,
    placeholder: item.placeholder,
    tipVi: item.tip,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Category 3: Fractions, Decimals & Percentages
// ─────────────────────────────────────────────────────────────────────────────

const FRACTIONS_DECIMALS_BANK: ReadonlyArray<{
  spoken: string;
  expected: string;
  accepted: string[];
  formatHint: string;
  placeholder: string;
  tip: string;
}> = [
  {
    spoken: 'three quarters',
    expected: '3/4',
    accepted: ['3/4', '0.75'],
    formatHint: 'Nhập phân số dạng a/b (vd: 3/4)',
    placeholder: 'vd: 3/4',
    tip: 'a quarter = 1/4 → three quarters (hoặc three fourths) = 3/4.',
  },
  {
    spoken: 'two fifths',
    expected: '2/5',
    accepted: ['2/5'],
    formatHint: 'Nhập phân số dạng a/b (vd: 2/5)',
    placeholder: 'vd: 2/5',
    tip: 'Tử số đọc số đếm (two), mẫu số đọc số thứ tự thêm -s (fifths).',
  },
  {
    spoken: 'zero point five percent',
    expected: '0.5%',
    accepted: ['0.5%', '0.5'],
    formatHint: 'Nhập số phần trăm kèm ký hiệu % (vd: 0.5%)',
    placeholder: 'vd: 0.5%',
    tip: 'Tiếng Anh dùng dấu chấm "." (point) cho phần thập phân.',
  },
  {
    spoken: 'twelve point seven five percent',
    expected: '12.75%',
    accepted: ['12.75%', '12.75'],
    formatHint: 'Nhập số phần trăm (vd: 12.75%)',
    placeholder: 'vd: 12.75%',
    tip: 'Phần thập phân đọc từng chữ số: "seven five" = .75.',
  },
  {
    spoken: 'three point one four',
    expected: '3.14',
    accepted: ['3.14'],
    formatHint: 'Nhập số thập phân dùng dấu chấm (vd: 3.14)',
    placeholder: 'vd: 3.14',
    tip: 'point one four = .14.',
  },
  {
    spoken: 'five eighths',
    expected: '5/8',
    accepted: ['5/8'],
    formatHint: 'Nhập phân số dạng a/b (vd: 5/8)',
    placeholder: 'vd: 5/8',
    tip: 'five (tử số) + eighths (mẫu số 8) = 5/8.',
  },
  {
    spoken: 'one third',
    expected: '1/3',
    accepted: ['1/3'],
    formatHint: 'Nhập phân số dạng a/b (vd: 1/3)',
    placeholder: 'vd: 1/3',
    tip: 'one third (hoặc a third) = 1/3.',
  },
  {
    spoken: 'zero point zero eight',
    expected: '0.08',
    accepted: ['0.08', '.08'],
    formatHint: 'Nhập số thập phân (vd: 0.08)',
    placeholder: 'vd: 0.08',
    tip: 'Đừng quên số 0 ngay sau dấu chấm khi nghe "point zero eight"!',
  },
  {
    spoken: 'sixty-four point five percent',
    expected: '64.5%',
    accepted: ['64.5%', '64.5'],
    formatHint: 'Nhập số phần trăm (vd: 64.5%)',
    placeholder: 'vd: 64.5%',
    tip: '64.5% đọc là sixty-four point five percent.',
  },
];

function generateFractionsDecimals(): NumbersChallenge {
  const item = pick(FRACTIONS_DECIMALS_BANK);
  return {
    id: makeId('fd'),
    category: 'fractions_decimals',
    categoryLabelVi: NUMBERS_CATEGORY_META.fractions_decimals.labelVi,
    spokenText: item.spoken,
    expectedAnswer: item.expected,
    acceptedAnswers: item.accepted,
    formatHintVi: item.formatHint,
    placeholder: item.placeholder,
    tipVi: item.tip,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Category 4: Years & Time
// ─────────────────────────────────────────────────────────────────────────────

const YEARS_TIME_BANK: ReadonlyArray<{
  spoken: string;
  expected: string;
  accepted: string[];
  formatHint: string;
  placeholder: string;
  tip: string;
}> = [
  {
    spoken: 'nineteen oh eight',
    expected: '1908',
    accepted: ['1908'],
    formatHint: 'Nhập năm 4 chữ số (YYYY)',
    placeholder: 'vd: 1908',
    tip: '"oh" trong năm đại diện cho chữ số 0: 19-0-8 = 1908.',
  },
  {
    spoken: 'twenty eighteen',
    expected: '2018',
    accepted: ['2018'],
    formatHint: 'Nhập năm 4 chữ số (YYYY)',
    placeholder: 'vd: 2018',
    tip: 'Năm từ 2010 trở đi thường chia đôi: twenty + eighteen = 2018.',
  },
  {
    spoken: 'nineteen ninety-five',
    expected: '1995',
    accepted: ['1995'],
    formatHint: 'Nhập năm 4 chữ số (YYYY)',
    placeholder: 'vd: 1995',
    tip: '19 + 95 = 1995.',
  },
  {
    spoken: 'twenty twenty-six',
    expected: '2026',
    accepted: ['2026'],
    formatHint: 'Nhập năm 4 chữ số (YYYY)',
    placeholder: 'vd: 2026',
    tip: 'twenty twenty-six = 2026.',
  },
  {
    spoken: 'two thousand and four',
    expected: '2004',
    accepted: ['2004'],
    formatHint: 'Nhập năm 4 chữ số (YYYY)',
    placeholder: 'vd: 2004',
    tip: 'Các năm 2000–2009 đọc nguyên khối "two thousand (and) four".',
  },
  {
    spoken: 'quarter past eight',
    expected: '08:15',
    accepted: ['08:15', '8:15'],
    formatHint: 'Nhập giờ dạng HH:MM (vd: 8:15 hoặc 08:15)',
    placeholder: 'vd: 08:15',
    tip: 'quarter past = hơn 15 phút → quarter past eight = 08:15.',
  },
  {
    spoken: 'half past two',
    expected: '02:30',
    accepted: ['02:30', '2:30'],
    formatHint: 'Nhập giờ dạng HH:MM (vd: 2:30 hoặc 02:30)',
    placeholder: 'vd: 02:30',
    tip: 'half past = hơn 30 phút → half past two = 02:30.',
  },
  {
    spoken: 'quarter to seven',
    expected: '06:45',
    accepted: ['06:45', '6:45'],
    formatHint: 'Nhập giờ dạng HH:MM (vd: 6:45 hoặc 06:45)',
    placeholder: 'vd: 06:45',
    tip: 'quarter to seven = 7 giờ kém 15 → tức là 06:45!',
  },
  {
    spoken: 'ten to five',
    expected: '04:50',
    accepted: ['04:50', '4:50'],
    formatHint: 'Nhập giờ dạng HH:MM (vd: 4:50 hoặc 04:50)',
    placeholder: 'vd: 04:50',
    tip: 'ten to five = 5 giờ kém 10 → 04:50.',
  },
  {
    spoken: 'twenty past eleven',
    expected: '11:20',
    accepted: ['11:20'],
    formatHint: 'Nhập giờ dạng HH:MM (vd: 11:20)',
    placeholder: 'vd: 11:20',
    tip: 'twenty past eleven = 11 giờ 20 phút.',
  },
];

function generateYearsTime(): NumbersChallenge {
  const item = pick(YEARS_TIME_BANK);
  return {
    id: makeId('yt'),
    category: 'years_time',
    categoryLabelVi: NUMBERS_CATEGORY_META.years_time.labelVi,
    spokenText: item.spoken,
    expectedAnswer: item.expected,
    acceptedAnswers: item.accepted,
    formatHintVi: item.formatHint,
    placeholder: item.placeholder,
    tipVi: item.tip,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Category 5: Phone Numbers & Order Codes (with double digits & oh/zero)
// ─────────────────────────────────────────────────────────────────────────────

const DIGIT_WORDS_UK = ['oh', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const DIGIT_WORDS_US = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

function speakDigitGroup(digits: string, accent: ListeningAccent): string {
  const words = accent === 'en-GB' ? DIGIT_WORDS_UK : DIGIT_WORDS_US;
  const parts: string[] = [];
  let i = 0;
  while (i < digits.length) {
    const ch = digits[i];
    const next = digits[i + 1];
    if (ch >= '0' && ch <= '9' && ch === next) {
      parts.push(`double ${words[Number(ch)]}`);
      i += 2;
    } else if (ch >= '0' && ch <= '9') {
      parts.push(words[Number(ch)]);
      i += 1;
    } else {
      parts.push(ch);
      i += 1;
    }
  }
  return parts.join(' ');
}

const PHONE_ORDER_TEMPLATES: ReadonlyArray<{
  isCode: boolean;
  groups: string[];
}> = [
  { isCode: false, groups: ['0774', '882', '910'] },
  { isCode: false, groups: ['0208', '553', '409'] },
  { isCode: false, groups: ['0791', '330', '662'] },
  { isCode: false, groups: ['415', '889', '2044'] },
  { isCode: false, groups: ['212', '660', '7715'] },
  { isCode: true, groups: ['UK', '4479'] },
  { isCode: true, groups: ['AB', '3088'] },
  { isCode: true, groups: ['ORD', '9920'] },
  { isCode: true, groups: ['LX', '5514'] },
];

function generatePhoneOrder(accent: ListeningAccent): NumbersChallenge {
  const tpl = pick(PHONE_ORDER_TEMPLATES);
  if (tpl.isCode) {
    const letters = tpl.groups[0];
    const digits = tpl.groups[1];
    const spokenLetters = letters.split('').join(' ');
    const spokenDigits = speakDigitGroup(digits, accent);
    const expected = `${letters}-${digits}`;
    return {
      id: makeId('po'),
      category: 'phone_order',
      categoryLabelVi: NUMBERS_CATEGORY_META.phone_order.labelVi,
      spokenText: `${spokenLetters}, dash, ${spokenDigits}`,
      expectedAnswer: expected,
      acceptedAnswers: [expected, `${letters}${digits}`],
      formatHintVi: 'Nhập mã đơn hàng gồm chữ và số (vd: AB-3088 hoặc AB3088)',
      placeholder: 'vd: AB-3088',
      tipVi: 'Nghe cụm "double + số" là lặp 2 chữ số giống nhau; "oh" là số 0.',
    };
  }

  const spoken = tpl.groups.map((g) => speakDigitGroup(g, accent)).join(', ');
  const expected = tpl.groups.join(' ');
  const compact = tpl.groups.join('');
  return {
    id: makeId('po'),
    category: 'phone_order',
    categoryLabelVi: NUMBERS_CATEGORY_META.phone_order.labelVi,
    spokenText: spoken,
    expectedAnswer: expected,
    acceptedAnswers: [expected, compact],
    formatHintVi: 'Nhập dãy số điện thoại (có hoặc không có khoảng trắng đều được)',
    placeholder: 'vd: 0774 882 910',
    tipVi:
      accent === 'en-GB'
        ? 'Giọng Anh hay đọc số 0 là "oh" và lặp đôi là "double seven" (= 77).'
        : 'Chú ý cụm "double + chữ số" (= 2 số giống nhau liên tiếp) và nhịp nghỉ giữa các nhóm.',
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Category 6: Dates UK (DD/MM/YYYY) vs US (MM/DD/YYYY)
// ─────────────────────────────────────────────────────────────────────────────

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const ORDINAL_DAYS: Record<number, string> = {
  1: 'first',
  2: 'second',
  3: 'third',
  4: 'fourth',
  5: 'fifth',
  6: 'sixth',
  7: 'seventh',
  8: 'eighth',
  9: 'ninth',
  10: 'tenth',
  11: 'eleventh',
  12: 'twelfth',
  13: 'thirteenth',
  14: 'fourteenth',
  15: 'fifteenth',
  16: 'sixteenth',
  17: 'seventeenth',
  18: 'eighteenth',
  19: 'nineteenth',
  20: 'twentieth',
  21: 'twenty-first',
  22: 'twenty-second',
  23: 'twenty-third',
  24: 'twenty-fourth',
  25: 'twenty-fifth',
  26: 'twenty-sixth',
  27: 'twenty-seventh',
  28: 'twenty-eighth',
};

const DATE_YEARS: ReadonlyArray<{ year: string; spoken: string }> = [
  { year: '1998', spoken: 'nineteen ninety-eight' },
  { year: '2005', spoken: 'two thousand and five' },
  { year: '2016', spoken: 'twenty sixteen' },
  { year: '2019', spoken: 'twenty nineteen' },
  { year: '2024', spoken: 'twenty twenty-four' },
  { year: '2026', spoken: 'twenty twenty-six' },
];

function generateDateUkUs(accent: ListeningAccent): NumbersChallenge {
  const monthIdx = Math.floor(Math.random() * 12);
  const monthNum = monthIdx + 1;
  const dayNum = Math.floor(Math.random() * 28) + 1;
  const yearObj = pick(DATE_YEARS);

  const dd = String(dayNum).padStart(2, '0');
  const mm = String(monthNum).padStart(2, '0');
  const monthName = MONTH_NAMES[monthIdx]!;
  const dayOrdinal = ORDINAL_DAYS[dayNum] ?? `${dayNum}th`;

  if (accent === 'en-GB') {
    const expected = `${dd}/${mm}/${yearObj.year}`;
    return {
      id: makeId('dt'),
      category: 'dates_uk_us',
      categoryLabelVi: 'Ngày tháng (Hệ UK: DD/MM/YYYY)',
      spokenText: `the ${dayOrdinal} of ${monthName}, ${yearObj.spoken}`,
      expectedAnswer: expected,
      acceptedAnswers: [expected, `${dayNum}/${monthNum}/${yearObj.year}`],
      formatHintVi: '🇬🇧 Bắt buộc nhập hệ Anh–Anh: DD/MM/YYYY (Ngày/Tháng/Năm)',
      placeholder: 'DD/MM/YYYY (vd: 14/03/2026)',
      tipVi: `Hệ Anh–Anh (UK) đọc Ngày trước Tháng sau: "the ${dayOrdinal} of ${monthName}" → ${expected}.`,
    };
  }

  const expected = `${mm}/${dd}/${yearObj.year}`;
  return {
    id: makeId('dt'),
    category: 'dates_uk_us',
    categoryLabelVi: 'Ngày tháng (Hệ US: MM/DD/YYYY)',
    spokenText: `${monthName} ${dayOrdinal}, ${yearObj.spoken}`,
    expectedAnswer: expected,
    acceptedAnswers: [expected, `${monthNum}/${dayNum}/${yearObj.year}`],
    formatHintVi: '🇺🇸 Bắt buộc nhập hệ Anh–Mỹ: MM/DD/YYYY (Tháng/Ngày/Năm)',
    placeholder: 'MM/DD/YYYY (vd: 03/14/2026)',
    tipVi: `Hệ Anh–Mỹ (US) đọc Tháng trước Ngày sau: "${monthName} ${dayOrdinal}" → ${expected}.`,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Generator & Character-by-Character Grader
// ─────────────────────────────────────────────────────────────────────────────

const ALL_CATEGORIES: NumbersCategoryId[] = [
  'teen_ty',
  'large_currency',
  'fractions_decimals',
  'years_time',
  'phone_order',
  'dates_uk_us',
];

export function generateNumbersChallenge(
  mode: NumbersModeFilter,
  accent: ListeningAccent
): NumbersChallenge {
  const category = mode === 'mixed' ? pick(ALL_CATEGORIES) : mode;

  switch (category) {
    case 'teen_ty':
      return generateTeenTy();
    case 'large_currency':
      return generateLargeCurrency();
    case 'fractions_decimals':
      return generateFractionsDecimals();
    case 'years_time':
      return generateYearsTime();
    case 'phone_order':
      return generatePhoneOrder(accent);
    case 'dates_uk_us':
      return generateDateUkUs(accent);
  }
}

export function normalizeNumbersInput(
  raw: string,
  category: NumbersCategoryId
): string {
  let cleaned = raw
    .trim()
    .replace(/,/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();

  if (category === 'phone_order') {
    cleaned = cleaned.replace(/[\s-]/g, '');
  } else if (category === 'teen_ty' || category === 'fractions_decimals') {
    cleaned = cleaned.replace(/\s+/g, '');
  } else if (category === 'large_currency') {
    // Allow optional space between number and "million"/"billion"
    cleaned = cleaned.replace(/\s+/g, ' ');
  } else if (category === 'years_time') {
    cleaned = cleaned.replace(/\s+/g, '');
    // Normalize 8:15 -> 08:15
    const timeMatch = cleaned.match(/^(\d):(\d{2})$/);
    if (timeMatch) {
      cleaned = `0${timeMatch[1]}:${timeMatch[2]}`;
    }
  } else if (category === 'dates_uk_us') {
    cleaned = cleaned.replace(/[-.]/g, '/').replace(/\s+/g, '');
    const dateParts = cleaned.split('/');
    if (dateParts.length === 3) {
      cleaned = `${dateParts[0].padStart(2, '0')}/${dateParts[1].padStart(2, '0')}/${dateParts[2]}`;
    }
  }

  return cleaned;
}

export function gradeNumbersAnswer(
  userInput: string,
  challenge: NumbersChallenge
): NumbersGradeResult {
  const normalizedUser = normalizeNumbersInput(userInput, challenge.category);
  const normalizedExpected = normalizeNumbersInput(
    challenge.expectedAnswer,
    challenge.category
  );

  const normalizedAccepted = challenge.acceptedAnswers.map((ans) =>
    normalizeNumbersInput(ans, challenge.category)
  );

  const isCorrect = normalizedAccepted.includes(normalizedUser);

  // Build character-by-character diff comparing normalizedUser against normalizedExpected
  const maxLen = Math.max(normalizedUser.length, normalizedExpected.length);
  const charDiff: CharDiffToken[] = [];

  for (let i = 0; i < maxLen; i += 1) {
    const uChar = normalizedUser[i];
    const eChar = normalizedExpected[i];

    if (uChar !== undefined && eChar !== undefined) {
      charDiff.push({
        char: uChar,
        status: uChar === eChar ? 'match' : 'mismatch',
      });
    } else if (uChar !== undefined) {
      charDiff.push({ char: uChar, status: 'extra' });
    } else if (eChar !== undefined) {
      charDiff.push({ char: eChar, status: 'missing' });
    }
  }

  return {
    isCorrect,
    normalizedUser,
    normalizedExpected,
    charDiff,
  };
}

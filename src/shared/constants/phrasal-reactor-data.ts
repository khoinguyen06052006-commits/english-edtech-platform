export type CoreReactorVerb =
  | 'get'
  | 'take'
  | 'put'
  | 'look'
  | 'turn'
  | 'give'
  | 'run'
  | 'bring'
  | 'come'
  | 'make'
  | 'set'
  | 'break';

export type ReactorParticle =
  | 'up'
  | 'down'
  | 'in'
  | 'out'
  | 'off'
  | 'on'
  | 'over'
  | 'away'
  | 'back'
  | 'through';

export type PhrasalSeparability =
  | 'separable'
  | 'inseparable'
  | 'three-word'
  | 'intransitive';

export interface ParticleMetaphorMeta {
  particle: ReactorParticle;
  arrow: string;
  metaphorVi: string;
  nuanceSummaryVi: string;
  colorClass: string;
}

export interface PhrasalVerbEntry {
  id: string;
  verb: string;
  particle: ReactorParticle;
  fullPhrase: string;
  isCoreBench: boolean;
  meaningVi: string;
  spatialLogicVi: string;
  separability: PhrasalSeparability;
  formalEquivalent?: string;
  exampleEn: string;
  exampleVi: string;
  pronounTest: {
    correct: string;
    wrong?: string;
    noteVi: string;
  };
}

export interface PronounMagnetChallenge {
  id: string;
  verb: string;
  particle: string;
  pronoun: 'me' | 'it' | 'him' | 'her' | 'them';
  contextVi: string;
  /** 'middle' => verb [pronoun] particle ; 'after' => verb particle [pronoun] */
  correctSlot: 'middle' | 'after';
  sentenceBefore: string;
  sentenceAfter: string;
  explanationVi: string;
}

export const CORE_REACTOR_VERBS: CoreReactorVerb[] = [
  'get',
  'take',
  'put',
  'look',
  'turn',
  'give',
  'run',
  'bring',
  'come',
  'make',
  'set',
  'break',
];

export const PARTICLE_METAPHORS: Record<ReactorParticle, ParticleMetaphorMeta> = {
  up: {
    particle: 'up',
    arrow: '↑',
    metaphorVi: 'Tăng lên / Hoàn tất / Xuất hiện',
    nuanceSummaryVi:
      'Chỉ chuyển động đi lên, làm đầy đến hết (finish up) hoặc bỗng dưng xuất hiện (show up, turn up).',
    colorClass:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  down: {
    particle: 'down',
    arrow: '↓',
    metaphorVi: 'Giảm xuống / Dừng lại / Từ chối',
    nuanceSummaryVi:
      'Hạ mức độ xuống (turn down, cut down), ghi chép xuống giấy, hoặc dừng hoạt động (break down).',
    colorClass:
      'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200',
  },
  in: {
    particle: 'in',
    arrow: '⇥',
    metaphorVi: 'Vào trong / Nhượng bộ / Nộp',
    nuanceSummaryVi:
      'Di chuyển vào không gian kín, nộp bài vào hệ thống, hoặc chịu khuất phục (give in).',
    colorClass:
      'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200',
  },
  out: {
    particle: 'out',
    arrow: '⇤',
    metaphorVi: 'Lộ ra / Cạn kiệt / Giải quyết xong',
    nuanceSummaryVi:
      'Đưa bí mật ra ánh sáng (find out), dùng cạn sạch (run out), hoặc tháo gỡ rắc rối (work out, sort out).',
    colorClass:
      'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200',
  },
  off: {
    particle: 'off',
    arrow: '↗',
    metaphorVi: 'Tách rời / Hủy bỏ / Khởi hành',
    nuanceSummaryVi:
      'Cắt đứt tiếp xúc (take off, turn off), đẩy lùi lịch hoặc hủy sự kiện (put off, call off).',
    colorClass:
      'border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-400/50 dark:bg-orange-500/20 dark:text-orange-200',
  },
  on: {
    particle: 'on',
    arrow: '→',
    metaphorVi: 'Tiếp tục / Bật lên / Mặc vào',
    nuanceSummaryVi:
      'Duy trì dòng chảy không ngừng (carry on, go on), kích hoạt điện (turn on), đặt lên cơ thể (put on).',
    colorClass:
      'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-400/50 dark:bg-teal-500/20 dark:text-teal-200',
  },
  over: {
    particle: 'over',
    arrow: '↷',
    metaphorVi: 'Vượt qua / Xem kỹ / Tiếp quản',
    nuanceSummaryVi:
      'Bước qua chướng ngại vật (get over), lật xem kỹ từ đầu tới cuối (look over), chuyển giao quyền (take over).',
    colorClass:
      'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200',
  },
  away: {
    particle: 'away',
    arrow: '⇢',
    metaphorVi: 'Rời xa / Tránh đi / Cất bỏ',
    nuanceSummaryVi:
      'Đẩy khoảng cách ra xa khỏi vị trí hiện tại (put away, get away, give away).',
    colorClass:
      'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200',
  },
  back: {
    particle: 'back',
    arrow: '↩',
    metaphorVi: 'Quay lại / Trả lại / Kìm lại',
    nuanceSummaryVi:
      'Đảo ngược hướng trở về điểm xuất phát (come back, give back, look back).',
    colorClass:
      'border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-400/50 dark:bg-cyan-500/20 dark:text-cyan-200',
  },
  through: {
    particle: 'through',
    arrow: '⇒',
    metaphorVi: 'Xuyên suốt / Vượt qua / Kết nối',
    nuanceSummaryVi:
      'Đi từ đầu bên này sang đầu bên kia một thử thách hoặc kết nối đường dây thành công (get through).',
    colorClass:
      'border-fuchsia-300 bg-fuchsia-50 text-fuchsia-800 dark:border-fuchsia-400/50 dark:bg-fuchsia-500/20 dark:text-fuchsia-200',
  },
};

export const SEPARABILITY_META: Record<
  PhrasalSeparability,
  { labelVi: string; ruleVi: string; badgeClass: string }
> = {
  separable: {
    labelVi: 'Tách được (Separable)',
    ruleVi:
      'Danh từ đặt giữa hay cuối đều được, NHƯNG đại từ (it/me/them) BẮT BUỘC kẹp ở GIỮA!',
    badgeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  inseparable: {
    labelVi: 'Không tách được (Inseparable)',
    ruleVi:
      'Động từ và giới từ dính chặt nhau — cả danh từ lẫn đại từ luôn đứng SAU toàn cụm.',
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200',
  },
  'three-word': {
    labelVi: 'Cụm 3 từ (Không tách)',
    ruleVi:
      'Gồm 3 mảnh (VD: put up with, cut down on) — luôn giữ nguyên khối, đặt tân ngữ ở cuối.',
    badgeClass:
      'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200',
  },
  intransitive: {
    labelVi: 'Nội động từ (Không tân ngữ)',
    ruleVi: 'Bản thân cụm đã trọn nghĩa, không cần tân ngữ theo sau.',
    badgeClass:
      'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200',
  },
};

export const PHRASAL_VERBS_DB: PhrasalVerbEntry[] = [
  // --- GET (4) ---
  {
    id: 'pv-get-over',
    verb: 'get',
    particle: 'over',
    fullPhrase: 'get over',
    isCoreBench: true,
    meaningVi: 'vượt qua (cú sốc, bệnh tật, nỗi buồn)',
    spatialLogicVi:
      'GET (di chuyển tới) + OVER (bước vòng qua trên chướng ngại) = vượt qua bức tường khó khăn.',
    separability: 'inseparable',
    formalEquivalent: 'recover from',
    exampleEn: 'It took him two weeks to get over the flu.',
    exampleVi: 'Anh ấy mất hai tuần để khỏi hẳn trận cúm.',
    pronounTest: {
      correct: 'She finally got over it.',
      wrong: 'She finally got it over.',
      noteVi: 'Inseparable: "it" phải đứng sau "get over".',
    },
  },
  {
    id: 'pv-get-through',
    verb: 'get',
    particle: 'through',
    fullPhrase: 'get through',
    isCoreBench: true,
    meaningVi: 'vượt qua kỳ thi/giai đoạn khó; liên lạc được qua điện thoại',
    spatialLogicVi:
      'GET (đi tới) + THROUGH (xuyên thẳng qua đường hầm) = đi trọn vẹn sang đầu bên kia.',
    separability: 'inseparable',
    formalEquivalent: 'complete / connect',
    exampleEn: 'I tried calling twice, but I could not get through.',
    exampleVi: 'Tôi gọi hai lần nhưng không kết nối máy được.',
    pronounTest: {
      correct: 'We will get through it together.',
      wrong: 'We will get it through together.',
      noteVi: 'Không tách: đại từ đứng ngay sau "get through".',
    },
  },
  {
    id: 'pv-get-away',
    verb: 'get',
    particle: 'away',
    fullPhrase: 'get away',
    isCoreBench: true,
    meaningVi: 'trốn thoát; đi nghỉ xả hơi xa thành phố',
    spatialLogicVi:
      'GET (di chuyển) + AWAY (rời xa hẳn) = thoát ra khỏi áp lực hay nơi giam giữ.',
    separability: 'intransitive',
    formalEquivalent: 'escape',
    exampleEn: 'We need to get away for a quiet weekend by the sea.',
    exampleVi: 'Chúng ta cần đi nghỉ cuối tuần yên tĩnh bên biển.',
    pronounTest: {
      correct: 'The rabbit got away before the dog arrived.',
      noteVi: 'Nội động từ: không cần tân ngữ phía sau.',
    },
  },
  {
    id: 'pv-get-back',
    verb: 'get',
    particle: 'back',
    fullPhrase: 'get back',
    isCoreBench: true,
    meaningVi: 'quay trở về; lấy lại vật đã cho mượn',
    spatialLogicVi:
      'GET (nhận/đến) + BACK (hướng ngược lại) = trở về nhà hoặc thu hồi lại đồ của mình.',
    separability: 'separable',
    formalEquivalent: 'return / retrieve',
    exampleEn: 'Did you get your charger back from your cousin?',
    exampleVi: 'Bạn đã lấy lại cục sạc từ anh họ chưa?',
    pronounTest: {
      correct: 'I lent him my notes and got them back today.',
      wrong: 'I got back them today.',
      noteVi: 'Khi mang nghĩa "lấy lại", đại từ "them" phải kẹp giữa "get ... back".',
    },
  },

  // --- TAKE (4) ---
  {
    id: 'pv-take-off',
    verb: 'take',
    particle: 'off',
    fullPhrase: 'take off',
    isCoreBench: true,
    meaningVi: 'cởi (áo/giày); máy bay cất cánh; sự nghiệp phất lên',
    spatialLogicVi:
      'TAKE (nhấc lấy) + OFF (tách rời bề mặt) = tách quần áo khỏi người hoặc bánh máy bay rời đường băng.',
    separability: 'separable',
    formalEquivalent: 'remove / depart',
    exampleEn: 'Please take off your wet coat before entering.',
    exampleVi: 'Vui lòng cởi chiếc áo khoác ướt trước khi vào nhà.',
    pronounTest: {
      correct: 'Your jacket is soaked — take it off!',
      wrong: 'Take off it!',
      noteVi: 'Separable: "it" bắt buộc kẹp giữa "take" và "off".',
    },
  },
  {
    id: 'pv-take-over',
    verb: 'take',
    particle: 'over',
    fullPhrase: 'take over',
    isCoreBench: true,
    meaningVi: 'tiếp quản quyền kiểm soát, đảm nhận thay',
    spatialLogicVi:
      'TAKE (nắm lấy) + OVER (phủ lên trên vị trí điều khiển) = nắm quyền quản lý từ người trước.',
    separability: 'separable',
    formalEquivalent: 'assume control',
    exampleEn: 'She will take over the marketing team next quarter.',
    exampleVi: 'Cô ấy sẽ tiếp quản đội ngũ tiếp thị vào quý tới.',
    pronounTest: {
      correct: 'When the founder retired, his daughter took it over.',
      wrong: 'His daughter took over it.',
      noteVi: 'Separable: đại từ "it" kẹp giữa khi có tân ngữ trực tiếp.',
    },
  },
  {
    id: 'pv-take-up',
    verb: 'take',
    particle: 'up',
    fullPhrase: 'take up',
    isCoreBench: true,
    meaningVi: 'bắt đầu một sở thích mới; chiếm (thời gian/không gian)',
    spatialLogicVi:
      'TAKE (nhặt cầm) + UP (nâng lên để dùng) = bắt đầu theo đuổi một thú vui hoặc chiếm trọn diện tích.',
    separability: 'separable',
    formalEquivalent: 'adopt / occupy',
    exampleEn: 'My dad decided to take up photography at age fifty.',
    exampleVi: 'Bố tôi quyết định bắt đầu chơi nhiếp ảnh ở tuổi năm mươi.',
    pronounTest: {
      correct: 'Yoga looked relaxing, so I took it up last winter.',
      wrong: 'So I took up it last winter.',
      noteVi: 'Separable: kẹp "it" vào giữa "took ... up".',
    },
  },
  {
    id: 'pv-take-in',
    verb: 'take',
    particle: 'in',
    fullPhrase: 'take in',
    isCoreBench: true,
    meaningVi: 'tiếp thu thông tin; cưu mang; lừa gạt (bị động)',
    spatialLogicVi:
      'TAKE (đưa) + IN (vào bên trong đầu/nhà) = hấp thụ kiến thức hoặc đón ai vào nhà.',
    separability: 'separable',
    formalEquivalent: 'absorb / comprehend',
    exampleEn: 'The lecture was so dense that I could barely take it all in.',
    exampleVi: 'Bài giảng quá dày đặc kiến thức khiến tôi khó tiếp thu hết.',
    pronounTest: {
      correct: 'Give me a minute to take it in.',
      wrong: 'Give me a minute to take in it.',
      noteVi: 'Separable: đại từ "it" luôn đứng giữa "take ... in".',
    },
  },

  // --- PUT (5) ---
  {
    id: 'pv-put-off',
    verb: 'put',
    particle: 'off',
    fullPhrase: 'put off',
    isCoreBench: true,
    meaningVi: 'trì hoãn sang lúc khác; làm mất hứng',
    spatialLogicVi:
      'PUT (đặt) + OFF (tách rời khỏi lịch hiện tại) = đẩy công việc rời ra khỏi hôm nay.',
    separability: 'separable',
    formalEquivalent: 'postpone',
    exampleEn: 'Never put off until tomorrow what you can finish today.',
    exampleVi: 'Đừng bao giờ trì hoãn sang ngày mai việc bạn có thể làm xong hôm nay.',
    pronounTest: {
      correct: 'We cannot put it off any longer.',
      wrong: 'We cannot put off it any longer.',
      noteVi: 'Separable: "put it off" là chuẩn 100%.',
    },
  },
  {
    id: 'pv-put-on',
    verb: 'put',
    particle: 'on',
    fullPhrase: 'put on',
    isCoreBench: true,
    meaningVi: 'mặc vào (quần áo), đeo vào; bật nhạc; tăng cân',
    spatialLogicVi:
      'PUT (đặt) + ON (lên trên bề mặt cơ thể) = khoác trang phục lên người.',
    separability: 'separable',
    formalEquivalent: 'wear / dress in',
    exampleEn: 'Put on a warm scarf — the wind is freezing outside.',
    exampleVi: 'Đeo khăn ấm vào đi — gió ngoài trời lạnh buốt đấy.',
    pronounTest: {
      correct: 'Here are your gloves; put them on.',
      wrong: 'Put on them.',
      noteVi: 'Separable: đại từ "them" bắt buộc nằm giữa "put ... on".',
    },
  },
  {
    id: 'pv-put-out',
    verb: 'put',
    particle: 'out',
    fullPhrase: 'put out',
    isCoreBench: true,
    meaningVi: 'dập tắt (lửa/thuốc lá); phát hành thông báo',
    spatialLogicVi:
      'PUT (đưa) + OUT (tắt hết ra ngoài sự sống/sáng) = làm ngọn lửa lịm tắt hoàn toàn.',
    separability: 'separable',
    formalEquivalent: 'extinguish',
    exampleEn: 'Firefighters worked rapidly to put out the campfire.',
    exampleVi: 'Lính cứu hỏa nhanh chóng dập tắt đống lửa trại.',
    pronounTest: {
      correct: 'Make sure the fire is safe — put it out completely.',
      wrong: 'Put out it completely.',
      noteVi: 'Separable: "put it out" mới đúng.',
    },
  },
  {
    id: 'pv-put-away',
    verb: 'put',
    particle: 'away',
    fullPhrase: 'put away',
    isCoreBench: true,
    meaningVi: 'cất đồ gọn gàng vào đúng chỗ',
    spatialLogicVi:
      'PUT (đặt) + AWAY (ra khỏi tầm mắt/mặt bàn) = dọn gọn vào ngăn tủ.',
    separability: 'separable',
    formalEquivalent: 'store / tidy',
    exampleEn: 'Please put away your textbooks after the review session.',
    exampleVi: 'Vui lòng cất gọn sách giáo khoa sau buổi ôn tập.',
    pronounTest: {
      correct: 'When you finish using the scissors, put them away.',
      wrong: 'Put away them.',
      noteVi: 'Separable: kẹp "them" vào giữa "put ... away".',
    },
  },
  {
    id: 'pv-put-up-with',
    verb: 'put',
    particle: 'up',
    fullPhrase: 'put up with',
    isCoreBench: true,
    meaningVi: 'chịu đựng (điều phiền toái mà không bỏ cuộc)',
    spatialLogicVi:
      'PUT UP (dựng đỡ lên cao) + WITH (cùng với) = gồng sức nâng chịu điều khó chịu đó.',
    separability: 'three-word',
    formalEquivalent: 'tolerate',
    exampleEn: 'I cannot put up with this construction noise anymore.',
    exampleVi: 'Tôi không thể chịu đựng tiếng ồn công trường này thêm nữa.',
    pronounTest: {
      correct: 'He is loud, yet his roommates put up with him.',
      wrong: 'His roommates put him up with.',
      noteVi: 'Cụm 3 từ: KHÔNG BAO GIỜ tách — đặt "him" ở cuối cùng.',
    },
  },

  // --- LOOK (4) ---
  {
    id: 'pv-look-up',
    verb: 'look',
    particle: 'up',
    fullPhrase: 'look up',
    isCoreBench: true,
    meaningVi: 'tra cứu (từ điển/thông tin); tình hình khởi sắc',
    spatialLogicVi:
      'LOOK (nhìn tìm) + UP (lôi nổi lên từ danh sách) = tra ra đúng mục thông tin cần tìm.',
    separability: 'separable',
    formalEquivalent: 'consult / search for',
    exampleEn: 'Whenever you meet a strange idiom, look it up right away.',
    exampleVi: 'Mỗi khi gặp thành ngữ lạ, hãy tra cứu nó ngay lập tức.',
    pronounTest: {
      correct: 'Do not guess the spelling — look it up!',
      wrong: 'Look up it!',
      noteVi: 'Separable: "look it up" (kẹp "it" ở giữa).',
    },
  },
  {
    id: 'pv-look-over',
    verb: 'look',
    particle: 'over',
    fullPhrase: 'look over',
    isCoreBench: true,
    meaningVi: 'xem lướt kiểm tra kỹ lại (bài viết, hợp đồng)',
    spatialLogicVi:
      'LOOK (nhìn) + OVER (quét mắt khắp bề mặt từ đầu đến cuối) = rà soát tổng thể.',
    separability: 'separable',
    formalEquivalent: 'inspect / review',
    exampleEn: 'Could you look over my essay before I submit it?',
    exampleVi: 'Bạn có thể xem rà lại bài luận giúp mình trước khi nộp không?',
    pronounTest: {
      correct: 'Here is the draft — please look it over.',
      wrong: 'Please look over it.',
      noteVi: 'Separable khi mang nghĩa kiểm tra rà soát: "look it over".',
    },
  },
  {
    id: 'pv-look-back',
    verb: 'look',
    particle: 'back',
    fullPhrase: 'look back',
    isCoreBench: true,
    meaningVi: 'ngoái nhìn lại quá khứ, hồi tưởng',
    spatialLogicVi:
      'LOOK (nhìn) + BACK (quay hướng về phía sau) = nhìn về chặng đường đã qua.',
    separability: 'intransitive',
    formalEquivalent: 'reflect on',
    exampleEn: 'One year from now, you will look back and smile at your progress.',
    exampleVi: 'Một năm nữa, bạn sẽ nhìn lại và mỉm cười trước sự tiến bộ của mình.',
    pronounTest: {
      correct: 'Looking back on those months makes me proud.',
      noteVi: 'Nội động từ (khi thêm tân ngữ dùng giới từ "on": look back on it).',
    },
  },
  {
    id: 'pv-look-down-on',
    verb: 'look',
    particle: 'down',
    fullPhrase: 'look down on',
    isCoreBench: true,
    meaningVi: 'coi thường, nhìn ai bằng nửa con mắt',
    spatialLogicVi:
      'LOOK (nhìn) + DOWN (từ vị thế cao liếc xuống thấp) = tỏ thái độ khinh thường.',
    separability: 'three-word',
    formalEquivalent: 'despise',
    exampleEn: 'Good teachers never look down on beginners who make mistakes.',
    exampleVi: 'Người thầy giỏi không bao giờ coi thường người mới học mắc lỗi.',
    pronounTest: {
      correct: 'She felt they looked down on her.',
      wrong: 'They looked her down on.',
      noteVi: 'Cụm 3 từ không tách: "her" luôn đứng sau "look down on".',
    },
  },

  // --- TURN (4) ---
  {
    id: 'pv-turn-down',
    verb: 'turn',
    particle: 'down',
    fullPhrase: 'turn down',
    isCoreBench: true,
    meaningVi: 'từ chối (lời mời/đề nghị); vặn nhỏ âm lượng',
    spatialLogicVi:
      'TURN (xoay núm/lật) + DOWN (hạ thấp xuống/úp mặt xuống) = giảm volume hoặc bác bỏ đề nghị.',
    separability: 'separable',
    formalEquivalent: 'reject / decline',
    exampleEn: 'He had to turn down the job offer because it required relocation.',
    exampleVi: 'Anh ấy phải từ chối lời mời làm việc vì yêu cầu chuyển nơi ở.',
    pronounTest: {
      correct: 'The salary was too low, so she turned it down.',
      wrong: 'So she turned down it.',
      noteVi: 'Separable: "turned it down" (đại từ nằm giữa).',
    },
  },
  {
    id: 'pv-turn-on',
    verb: 'turn',
    particle: 'on',
    fullPhrase: 'turn on',
    isCoreBench: true,
    meaningVi: 'bật công tắc thiết bị điện, khởi động',
    spatialLogicVi:
      'TURN (xoay công tắc) + ON (chạm tiếp điểm hoạt động) = cấp điện chạy thiết bị.',
    separability: 'separable',
    formalEquivalent: 'activate',
    exampleEn: 'Could you turn on the desk lamp? It is getting dark.',
    exampleVi: 'Bạn bật đèn bàn lên được không? Trời tối dần rồi.',
    pronounTest: {
      correct: 'The projector is ready — turn it on.',
      wrong: 'Turn on it.',
      noteVi: 'Separable: luôn nói "turn it on", KHÔNG nói "turn on it"!',
    },
  },
  {
    id: 'pv-turn-out',
    verb: 'turn',
    particle: 'out',
    fullPhrase: 'turn out',
    isCoreBench: true,
    meaningVi: 'hóa ra là, kết quả cuối cùng là',
    spatialLogicVi:
      'TURN (xoay lật) + OUT (bộc lộ mặt thật ra ngoài) = sự thật/kết cục lộ rõ ở cuối chuyện.',
    separability: 'intransitive',
    formalEquivalent: 'prove to be',
    exampleEn: 'The confusing grammar rule turned out to be surprisingly simple.',
    exampleVi: 'Quy tắc ngữ pháp tưởng rối rắm ấy hóa ra lại đơn giản bất ngờ.',
    pronounTest: {
      correct: 'Everything turned out fine in the end.',
      noteVi: 'Nội động từ: không nhận tân ngữ đại từ trực tiếp.',
    },
  },
  {
    id: 'pv-turn-up',
    verb: 'turn',
    particle: 'up',
    fullPhrase: 'turn up',
    isCoreBench: true,
    meaningVi: 'bất ngờ xuất hiện; vặn to âm lượng',
    spatialLogicVi:
      'TURN (xoay) + UP (tăng cao lên / nổi hiện lên) = tăng volume hoặc lộ diện bất ngờ.',
    separability: 'separable',
    formalEquivalent: 'appear / increase',
    exampleEn: 'My lost keys finally turned up inside my gym bag.',
    exampleVi: 'Chùm chìa khóa bị mất cuối cùng lại xuất hiện trong túi tập gym.',
    pronounTest: {
      correct: 'I love this song — turn it up!',
      wrong: 'Turn up it!',
      noteVi: 'Khi mang nghĩa "vặn to", bắt buộc kẹp "it" ở giữa: "turn it up".',
    },
  },

  // --- GIVE (4) ---
  {
    id: 'pv-give-up',
    verb: 'give',
    particle: 'up',
    fullPhrase: 'give up',
    isCoreBench: true,
    meaningVi: 'từ bỏ (thói quen/nỗ lực), đầu hàng',
    spatialLogicVi:
      'GIVE (trao đi) + UP (giơ tay lên hoàn toàn) = buông bỏ hẳn không giữ nữa.',
    separability: 'separable',
    formalEquivalent: 'abandon / quit',
    exampleEn: 'She refused to give up on her dream of studying abroad.',
    exampleVi: 'Cô ấy từ chối từ bỏ giấc mơ du học của mình.',
    pronounTest: {
      correct: 'Smoking harmed his health, so he gave it up.',
      wrong: 'So he gave up it.',
      noteVi: 'Separable: "gave it up" — kẹp đại từ ở giữa.',
    },
  },
  {
    id: 'pv-give-in',
    verb: 'give',
    particle: 'in',
    fullPhrase: 'give in',
    isCoreBench: true,
    meaningVi: 'nhượng bộ, chịu thua áp lực; nộp bài',
    spatialLogicVi:
      'GIVE (nhường) + IN (lùi sụp vào bên trong) = không còn chống đỡ nổi nữa và nhượng bộ.',
    separability: 'intransitive',
    formalEquivalent: 'surrender / yield',
    exampleEn: 'After hours of begging, the parents finally gave in and adopted a kitten.',
    exampleVi: 'Sau nhiều giờ năn nỉ, bố mẹ cuối cùng đành nhượng bộ nhận nuôi một chú mèo con.',
    pronounTest: {
      correct: 'Stay strong and do not give in to temptation.',
      noteVi: 'Nghĩa "nhượng bộ" là nội động từ (đi với "to").',
    },
  },
  {
    id: 'pv-give-away',
    verb: 'give',
    particle: 'away',
    fullPhrase: 'give away',
    isCoreBench: true,
    meaningVi: 'tặng miễn phí; vô tình làm lộ bí mật',
    spatialLogicVi:
      'GIVE (đưa) + AWAY (đi xa khỏi tay mình) = cho hẳn không lấy tiền hoặc làm tuột mất bí mật.',
    separability: 'separable',
    formalEquivalent: 'donate / reveal',
    exampleEn: 'Do not give away the ending of the mystery movie!',
    exampleVi: 'Đừng tiết lộ đoạn kết của bộ phim trinh thám nhé!',
    pronounTest: {
      correct: 'Her nervous smile gave it away immediately.',
      wrong: 'Her smile gave away it.',
      noteVi: 'Separable: "gave it away" (kẹp "it" ở giữa).',
    },
  },
  {
    id: 'pv-give-back',
    verb: 'give',
    particle: 'back',
    fullPhrase: 'give back',
    isCoreBench: true,
    meaningVi: 'trả lại cho chủ cũ; cống hiến lại cho cộng đồng',
    spatialLogicVi:
      'GIVE (đưa) + BACK (trở ngược về chủ ban đầu) = hoàn trả nguyên vẹn.',
    separability: 'separable',
    formalEquivalent: 'return',
    exampleEn: 'Remember to give back the library book before Friday.',
    exampleVi: 'Nhớ trả lại cuốn sách thư viện trước thứ Sáu nhé.',
    pronounTest: {
      correct: 'That pen is mine — please give it back.',
      wrong: 'Please give back it.',
      noteVi: 'Separable: "give it back".',
    },
  },

  // --- RUN (3) ---
  {
    id: 'pv-run-out',
    verb: 'run',
    particle: 'out',
    fullPhrase: 'run out',
    isCoreBench: true,
    meaningVi: 'hết sạch, cạn kiệt (thời gian, tiền, pin)',
    spatialLogicVi:
      'RUN (chảy trôi) + OUT (chảy cạn hết ra ngoài) = thùng chứa không còn giọt nào.',
    separability: 'three-word',
    formalEquivalent: 'exhaust / deplete',
    exampleEn: 'We are about to run out of coffee beans.',
    exampleVi: 'Chúng ta sắp hết sạch hạt cà phê rồi.',
    pronounTest: {
      correct: 'We bought milk yesterday, yet we ran out of it already.',
      wrong: 'We ran it out of already.',
      noteVi: 'Cụm 3 từ "run out of": đại từ luôn đứng sau cùng.',
    },
  },
  {
    id: 'pv-run-over',
    verb: 'run',
    particle: 'over',
    fullPhrase: 'run over',
    isCoreBench: true,
    meaningVi: 'kéo dài quá giờ; cán qua; ôn lướt nhanh',
    spatialLogicVi:
      'RUN (chạy) + OVER (vượt lố qua vạch giới hạn) = lấn quá khung thời gian cho phép.',
    separability: 'inseparable',
    formalEquivalent: 'exceed / rehearse',
    exampleEn: 'Let us quickly run over the main points before the presentation.',
    exampleVi: 'Hãy cùng rà nhanh các ý chính trước buổi thuyết trình nhé.',
    pronounTest: {
      correct: 'The notes are short — let us run over them once.',
      wrong: 'Let us run them over once (nghĩa này đổi thành "cán xe qua"!).',
      noteVi: 'Inseparable cho nghĩa "ôn lướt": đặt "them" sau "run over".',
    },
  },
  {
    id: 'pv-run-through',
    verb: 'run',
    particle: 'through',
    fullPhrase: 'run through',
    isCoreBench: true,
    meaningVi: 'tập dượt từ đầu đến cuối; tiêu xài vèo hết',
    spatialLogicVi:
      'RUN (chạy) + THROUGH (xuyên suốt từ cảnh đầu tới cảnh cuối) = diễn tập trọn lượt.',
    separability: 'inseparable',
    formalEquivalent: 'rehearse',
    exampleEn: 'The cast will run through Act Two before lunch.',
    exampleVi: 'Đoàn kịch sẽ tập dượt xuyên suốt Hồi Hai trước bữa trưa.',
    pronounTest: {
      correct: 'We have five minutes — let us run through it again.',
      wrong: 'Let us run it through again.',
      noteVi: 'Inseparable: "it" đi ngay sau "run through".',
    },
  },

  // --- BRING (3) ---
  {
    id: 'pv-bring-up',
    verb: 'bring',
    particle: 'up',
    fullPhrase: 'bring up',
    isCoreBench: true,
    meaningVi: 'đề cập tới một chủ đề; nuôi nấng con cái lớn lên',
    spatialLogicVi:
      'BRING (mang) + UP (đưa nổi lên bàn thảo luận / nuôi cao lớn lên).',
    separability: 'separable',
    formalEquivalent: 'mention / raise',
    exampleEn: 'Why did you bring up that awkward topic at dinner?',
    exampleVi: 'Sao bạn lại nhắc tới chủ đề khó xử đó trong bữa tối vậy?',
    pronounTest: {
      correct: 'It is a sensitive issue, so do not bring it up.',
      wrong: 'Do not bring up it.',
      noteVi: 'Separable: "bring it up" (kẹp "it" ở giữa).',
    },
  },
  {
    id: 'pv-bring-back',
    verb: 'bring',
    particle: 'back',
    fullPhrase: 'bring back',
    isCoreBench: true,
    meaningVi: 'gợi nhớ lại ký ức; mang trở lại',
    spatialLogicVi:
      'BRING (đem) + BACK (quay ngược về hiện tại) = kéo kỷ niệm xưa ùa về.',
    separability: 'separable',
    formalEquivalent: 'evoke / restore',
    exampleEn: 'The smell of rain always brings back childhood memories.',
    exampleVi: 'Mùi mưa luôn gợi lại những ký ức tuổi thơ.',
    pronounTest: {
      correct: 'Those old photos really bring them back.',
      wrong: 'Those photos bring back them.',
      noteVi: 'Separable: đại từ "them" đứng giữa "bring ... back".',
    },
  },
  {
    id: 'pv-bring-out',
    verb: 'bring',
    particle: 'out',
    fullPhrase: 'bring out',
    isCoreBench: true,
    meaningVi: 'ra mắt sản phẩm mới; làm nổi bật phẩm chất tốt đẹp',
    spatialLogicVi:
      'BRING (đưa) + OUT (ra ngoài công chúng / ánh sáng) = công bố hoặc khơi dậy.',
    separability: 'separable',
    formalEquivalent: 'launch / highlight',
    exampleEn: 'Good friends always bring out the best in you.',
    exampleVi: 'Những người bạn tốt luôn khơi dậy điều tốt đẹp nhất trong bạn.',
    pronounTest: {
      correct: 'That color suits your eyes — it brings them out.',
      wrong: 'It brings out them.',
      noteVi: 'Separable: "brings them out".',
    },
  },

  // --- COME (3) ---
  {
    id: 'pv-come-up-with',
    verb: 'come',
    particle: 'up',
    fullPhrase: 'come up with',
    isCoreBench: true,
    meaningVi: 'nảy ra, nghĩ ra (ý tưởng, giải pháp)',
    spatialLogicVi:
      'COME UP (trồi lên khỏi mặt nước tư duy) + WITH (kèm theo sản phẩm) = nghĩ ra sáng kiến.',
    separability: 'three-word',
    formalEquivalent: 'devise / invent',
    exampleEn: 'Our team came up with a clever way to save electricity.',
    exampleVi: 'Nhóm tôi đã nghĩ ra một cách thông minh để tiết kiệm điện.',
    pronounTest: {
      correct: 'That is a brilliant plan — who came up with it?',
      wrong: 'Who came it up with?',
      noteVi: 'Cụm 3 từ không tách: "it" đặt ở cuối cùng.',
    },
  },
  {
    id: 'pv-come-out',
    verb: 'come',
    particle: 'out',
    fullPhrase: 'come out',
    isCoreBench: true,
    meaningVi: 'được phát hành (phim/sách/album); lộ rõ sự thật',
    spatialLogicVi:
      'COME (đi tới) + OUT (ra ngoài thế giới) = chính thức ra mắt công chúng.',
    separability: 'intransitive',
    formalEquivalent: 'be released',
    exampleEn: 'The new season of our favorite series comes out next Friday.',
    exampleVi: 'Mùa mới của bộ phim yêu thích sẽ ra mắt vào thứ Sáu tới.',
    pronounTest: {
      correct: 'Her debut novel came out last autumn.',
      noteVi: 'Nội động từ: không nhận tân ngữ sau.',
    },
  },
  {
    id: 'pv-come-back',
    verb: 'come',
    particle: 'back',
    fullPhrase: 'come back',
    isCoreBench: true,
    meaningVi: 'quay trở lại; thịnh hành trở lại (xu hướng)',
    spatialLogicVi:
      'COME (đi tới) + BACK (trở về điểm cũ) = trở lại nơi xuất phát.',
    separability: 'intransitive',
    formalEquivalent: 'return',
    exampleEn: 'Vintage film cameras are slowly coming back into fashion.',
    exampleVi: 'Máy ảnh phim cổ điển đang dần thịnh hành trở lại.',
    pronounTest: {
      correct: 'Please come back soon!',
      noteVi: 'Nội động từ: không có tân ngữ trực tiếp.',
    },
  },

  // --- MAKE (2) ---
  {
    id: 'pv-make-up',
    verb: 'make',
    particle: 'up',
    fullPhrase: 'make up',
    isCoreBench: true,
    meaningVi: 'bịa chuyện; làm hòa; chiếm tỷ lệ; bù đắp',
    spatialLogicVi:
      'MAKE (tạo ra) + UP (dựng từ hư không lên / lấp đầy cho trọn) = bịa ra câu chuyện hoặc hàn gắn.',
    separability: 'separable',
    formalEquivalent: 'invent / reconcile',
    exampleEn: 'He had to make up an excuse for arriving twenty minutes late.',
    exampleVi: 'Anh ấy phải bịa ra một cái cớ vì đến muộn hai mươi phút.',
    pronounTest: {
      correct: 'That story is not true — you made it up!',
      wrong: 'You made up it!',
      noteVi: 'Separable: "made it up" (kẹp "it" ở giữa).',
    },
  },
  {
    id: 'pv-make-out',
    verb: 'make',
    particle: 'out',
    fullPhrase: 'make out',
    isCoreBench: true,
    meaningVi: 'nhìn/nghe ra được lờ mờ trong điều kiện khó',
    spatialLogicVi:
      'MAKE (định hình) + OUT (tách rõ hình khối ra khỏi màn sương) = nhận diện được.',
    separability: 'separable',
    formalEquivalent: 'discern / distinguish',
    exampleEn: 'In the heavy fog, I could barely make out the road signs.',
    exampleVi: 'Trong lớp sương mù dày đặc, tôi khó lòng nhìn rõ các biển báo đường.',
    pronounTest: {
      correct: 'His handwriting is tiny — I cannot make it out.',
      wrong: 'I cannot make out it.',
      noteVi: 'Separable: "make it out".',
    },
  },

  // --- SET (2) ---
  {
    id: 'pv-set-up',
    verb: 'set',
    particle: 'up',
    fullPhrase: 'set up',
    isCoreBench: true,
    meaningVi: 'thiết lập, cài đặt; thành lập công ty/sự kiện',
    spatialLogicVi:
      'SET (đặt) + UP (dựng đứng lên sẵn sàng vận hành) = khởi tạo hệ thống.',
    separability: 'separable',
    formalEquivalent: 'establish / configure',
    exampleEn: 'They set up a free community library in their neighborhood.',
    exampleVi: 'Họ đã thành lập một thư viện cộng đồng miễn phí trong khu phố.',
    pronounTest: {
      correct: 'The new router arrived — can you help me set it up?',
      wrong: 'Can you help me set up it?',
      noteVi: 'Separable: "set it up".',
    },
  },
  {
    id: 'pv-set-off',
    verb: 'set',
    particle: 'off',
    fullPhrase: 'set off',
    isCoreBench: true,
    meaningVi: 'khởi hành chuyến đi; kích hoạt chuông báo động',
    spatialLogicVi:
      'SET (đặt bước) + OFF (tách rời điểm xuất phát / bung nổ kích hoạt).',
    separability: 'separable',
    formalEquivalent: 'depart / trigger',
    exampleEn: 'We set off at dawn to avoid the holiday traffic.',
    exampleVi: 'Chúng tôi khởi hành lúc bình minh để tránh kẹt xe ngày lễ.',
    pronounTest: {
      correct: 'Burnt toast set the smoke alarm off — it set it off twice!',
      wrong: 'It set off it twice.',
      noteVi: 'Khi mang nghĩa "kích hoạt", tách đại từ: "set it off".',
    },
  },

  // --- BREAK (3) ---
  {
    id: 'pv-break-down',
    verb: 'break',
    particle: 'down',
    fullPhrase: 'break down',
    isCoreBench: true,
    meaningVi: 'xe/máy bị hỏng; chia nhỏ vấn đề; suy sụp cảm xúc',
    spatialLogicVi:
      'BREAK (vỡ) + DOWN (sụp đổ xuống mức 0 / tách xuống thành mảnh nhỏ dễ xử lý).',
    separability: 'separable',
    formalEquivalent: 'malfunction / analyze',
    exampleEn: 'Let us break down this long sentence into three simple clauses.',
    exampleVi: 'Hãy chia nhỏ câu dài này thành ba mệnh đề đơn giản.',
    pronounTest: {
      correct: 'That chart is confusing — can you break it down for us?',
      wrong: 'Can you break down it for us?',
      noteVi: 'Nghĩa "chia nhỏ phân tích" tách được: "break it down".',
    },
  },
  {
    id: 'pv-break-out',
    verb: 'break',
    particle: 'out',
    fullPhrase: 'break out',
    isCoreBench: true,
    meaningVi: 'bùng phát bất ngờ (dịch bệnh, đám cháy, xung đột); vượt ngục',
    spatialLogicVi:
      'BREAK (phá vỡ) + OUT (bung mạnh ra bên ngoài khỏi sự kiềm chế).',
    separability: 'intransitive',
    formalEquivalent: 'erupt',
    exampleEn: 'Applause broke out across the hall as the orchestra finished.',
    exampleVi: 'Tiếng vỗ tay vỡ òa khắp hội trường khi dàn nhạc kết thúc.',
    pronounTest: {
      correct: 'A small fire broke out in the kitchen.',
      noteVi: 'Nội động từ: không nhận tân ngữ.',
    },
  },
  {
    id: 'pv-break-through',
    verb: 'break',
    particle: 'through',
    fullPhrase: 'break through',
    isCoreBench: true,
    meaningVi: 'tạo đột phá xuyên qua rào cản',
    spatialLogicVi:
      'BREAK (đập vỡ) + THROUGH (xuyên thủng sang bên kia) = đột phá giới hạn.',
    separability: 'inseparable',
    formalEquivalent: 'penetrate / overcome',
    exampleEn: 'Sunlight finally broke through the thick winter clouds.',
    exampleVi: 'Ánh nắng cuối cùng đã xuyên qua lớp mây mùa đông dày đặc.',
    pronounTest: {
      correct: 'The barrier was tough, yet they broke through it.',
      wrong: 'They broke it through.',
      noteVi: 'Inseparable: "it" đứng sau "break through".',
    },
  },

  // --- 14 POPULAR BONUS PHRASAL VERBS (Bringing total to 51!) ---
  {
    id: 'pv-call-off',
    verb: 'call',
    particle: 'off',
    fullPhrase: 'call off',
    isCoreBench: false,
    meaningVi: 'hủy bỏ (sự kiện, trận đấu, cuộc họp)',
    spatialLogicVi:
      'CALL (gọi thông báo) + OFF (tách bỏ khỏi kế hoạch) = tuyên bố hủy.',
    separability: 'separable',
    formalEquivalent: 'cancel',
    exampleEn: 'They had to call off the outdoor concert due to lightning.',
    exampleVi: 'Họ buộc phải hủy buổi hòa nhạc ngoài trời vì sấm sét.',
    pronounTest: {
      correct: 'The storm got worse, so they called it off.',
      wrong: 'So they called off it.',
      noteVi: 'Separable: "called it off".',
    },
  },
  {
    id: 'pv-carry-on',
    verb: 'carry',
    particle: 'on',
    fullPhrase: 'carry on',
    isCoreBench: false,
    meaningVi: 'tiếp tục làm việc đang dang dở',
    spatialLogicVi:
      'CARRY (mang theo) + ON (đi tiếp trên con đường) = tiếp diễn không dừng.',
    separability: 'intransitive',
    formalEquivalent: 'continue',
    exampleEn: 'Keep calm and carry on practicing ten minutes every day.',
    exampleVi: 'Bình tĩnh và tiếp tục luyện tập mười phút mỗi ngày nhé.',
    pronounTest: {
      correct: 'Sorry for the interruption — please carry on!',
      noteVi: 'Thường dùng nội động từ hoặc "carry on with it".',
    },
  },
  {
    id: 'pv-cut-down-on',
    verb: 'cut',
    particle: 'down',
    fullPhrase: 'cut down on',
    isCoreBench: false,
    meaningVi: 'cắt giảm (đường, cà phê, chi tiêu)',
    spatialLogicVi:
      'CUT (cắt bớt) + DOWN (hạ mức xuống thấp) + ON = giảm liều lượng tiêu thụ.',
    separability: 'three-word',
    formalEquivalent: 'reduce',
    exampleEn: 'I am trying to cut down on sugary drinks this month.',
    exampleVi: 'Tháng này tôi đang cố cắt giảm đồ uống nhiều đường.',
    pronounTest: {
      correct: 'Too much caffeine keeps me awake, so I cut down on it.',
      wrong: 'I cut it down on.',
      noteVi: 'Cụm 3 từ: luôn đặt đại từ "it" sau cùng.',
    },
  },
  {
    id: 'pv-figure-out',
    verb: 'figure',
    particle: 'out',
    fullPhrase: 'figure out',
    isCoreBench: false,
    meaningVi: 'tìm ra lời giải, hiểu ra ngọn ngành',
    spatialLogicVi:
      'FIGURE (tính toán suy luận) + OUT (làm lộ rõ đáp án ra ngoài).',
    separability: 'separable',
    formalEquivalent: 'solve / determine',
    exampleEn: 'It took me ten minutes to figure out how the subway map works.',
    exampleVi: 'Tôi mất mười phút để hiểu cách đọc bản đồ tàu điện ngầm.',
    pronounTest: {
      correct: 'Do not worry — we will figure it out together.',
      wrong: 'We will figure out it together.',
      noteVi: 'Separable: "figure it out" (rất hay dùng trong giao tiếp!).',
    },
  },
  {
    id: 'pv-find-out',
    verb: 'find',
    particle: 'out',
    fullPhrase: 'find out',
    isCoreBench: false,
    meaningVi: 'phát hiện ra, tìm hiểu được sự thật',
    spatialLogicVi:
      'FIND (tìm thấy) + OUT (kéo thông tin ẩn ra ánh sáng) = khám phá ra.',
    separability: 'separable',
    formalEquivalent: 'discover',
    exampleEn: 'How did you find out about this hidden jazz cafe?',
    exampleVi: 'Làm sao bạn phát hiện ra quán cà phê nhạc jazz giấu kín này thế?',
    pronounTest: {
      correct: 'Keep it quiet — I do not want him to find it out.',
      wrong: 'Find out it.',
      noteVi: 'Separable khi đi với đại từ tân ngữ trực tiếp: "find it out".',
    },
  },
  {
    id: 'pv-hold-on',
    verb: 'hold',
    particle: 'on',
    fullPhrase: 'hold on',
    isCoreBench: false,
    meaningVi: 'chờ một chút; bám chặt lấy',
    spatialLogicVi:
      'HOLD (nắm giữ) + ON (tiếp tục bám chặt vào đường dây/tay vịn).',
    separability: 'intransitive',
    formalEquivalent: 'wait / persist',
    exampleEn: 'Hold on a second — let me grab a pen to write that down.',
    exampleVi: 'Chờ mình một giây — để mình lấy cây bút ghi lại đã.',
    pronounTest: {
      correct: 'Hold on! I am coming right now.',
      noteVi: 'Nội động từ (khi bám vào vật dùng "hold on to it").',
    },
  },
  {
    id: 'pv-keep-up-with',
    verb: 'keep',
    particle: 'up',
    fullPhrase: 'keep up with',
    isCoreBench: false,
    meaningVi: 'bắt kịp tốc độ, theo kịp xu hướng',
    spatialLogicVi:
      'KEEP (giữ) + UP (ngang bằng đỉnh tốc độ) + WITH (cùng người dẫn đầu).',
    separability: 'three-word',
    formalEquivalent: 'stay abreast of',
    exampleEn: 'She walked so fast that I could barely keep up with her.',
    exampleVi: 'Cô ấy đi nhanh tới mức tôi khó lòng theo kịp.',
    pronounTest: {
      correct: 'Technology evolves quickly, so we try to keep up with it.',
      wrong: 'We try to keep it up with.',
      noteVi: 'Cụm 3 từ không tách: "it" ở sau cùng.',
    },
  },
  {
    id: 'pv-let-down',
    verb: 'let',
    particle: 'down',
    fullPhrase: 'let down',
    isCoreBench: true,
    meaningVi: 'làm ai thất vọng',
    spatialLogicVi:
      'LET (buông) + DOWN (rơi tụt xuống từ kỳ vọng cao) = làm người ta hụt hẫng.',
    separability: 'separable',
    formalEquivalent: 'disappoint',
    exampleEn: 'Thank you for trusting me — I promise I will not let you down.',
    exampleVi: 'Cảm ơn vì đã tin tưởng tôi — tôi hứa sẽ không làm bạn thất vọng.',
    pronounTest: {
      correct: 'I will not let you down.',
      wrong: 'I will not let down you.',
      noteVi: 'Separable: "let you down" — đại từ luôn ở giữa!',
    },
  },
  {
    id: 'pv-pick-up',
    verb: 'pick',
    particle: 'up',
    fullPhrase: 'pick up',
    isCoreBench: false,
    meaningVi: 'đón ai bằng xe; nhặt lên; học lỏm nhanh ngôn ngữ',
    spatialLogicVi:
      'PICK (chọn nhấc) + UP (đưa lên xe / tiếp thu nhanh lên đầu).',
    separability: 'separable',
    formalEquivalent: 'collect / acquire',
    exampleEn: 'Can you pick me up at the station at seven?',
    exampleVi: 'Bạn có thể đón mình ở nhà ga lúc bảy giờ không?',
    pronounTest: {
      correct: 'Can you pick me up at seven?',
      wrong: 'Can you pick up me at seven?',
      noteVi: 'Kinh điển nhất! Đại từ "me" BẮT BUỘC kẹp giữa "pick ... up".',
    },
  },
  {
    id: 'pv-point-out',
    verb: 'point',
    particle: 'out',
    fullPhrase: 'point out',
    isCoreBench: false,
    meaningVi: 'chỉ ra (lỗi sai, chi tiết quan trọng)',
    spatialLogicVi:
      'POINT (chỉ tay) + OUT (tách nổi bật ra cho mọi người thấy rõ).',
    separability: 'separable',
    formalEquivalent: 'indicate / highlight',
    exampleEn: 'She politely pointed out a small typo in my slide.',
    exampleVi: 'Cô ấy lịch sự chỉ ra một lỗi đánh máy nhỏ trên slide của tôi.',
    pronounTest: {
      correct: 'Thanks for pointing it out before the meeting!',
      wrong: 'Thanks for pointing out it!',
      noteVi: 'Separable: "pointing it out".',
    },
  },
  {
    id: 'pv-show-up',
    verb: 'show',
    particle: 'up',
    fullPhrase: 'show up',
    isCoreBench: false,
    meaningVi: 'xuất hiện, có mặt (thường sau khi chờ đợi)',
    spatialLogicVi:
      'SHOW (hiện ra) + UP (nổi lên trước mắt mọi người) = có mặt đúng hẹn/muộn.',
    separability: 'intransitive',
    formalEquivalent: 'arrive / attend',
    exampleEn: 'Half of success in learning English is simply showing up every day.',
    exampleVi: 'Một nửa thành công khi học tiếng Anh chỉ đơn giản là có mặt mỗi ngày.',
    pronounTest: {
      correct: 'He showed up ten minutes early.',
      noteVi: 'Nội động từ: không nhận tân ngữ.',
    },
  },
  {
    id: 'pv-sort-out',
    verb: 'sort',
    particle: 'out',
    fullPhrase: 'sort out',
    isCoreBench: false,
    meaningVi: 'giải quyết ổn thỏa, sắp xếp phân loại ngăn nắp',
    spatialLogicVi:
      'SORT (phân loại) + OUT (gỡ rối sạch sẽ ra ngoài) = xử lý xong xuôi.',
    separability: 'separable',
    formalEquivalent: 'resolve / organize',
    exampleEn: 'Do not panic — we can sort out this booking error in five minutes.',
    exampleVi: 'Đừng hoảng — chúng ta có thể giải quyết lỗi đặt vé này trong năm phút.',
    pronounTest: {
      correct: 'Leave the billing issue with me; I will sort it out.',
      wrong: 'I will sort out it.',
      noteVi: 'Separable: "sort it out".',
    },
  },
  {
    id: 'pv-wear-out',
    verb: 'wear',
    particle: 'out',
    fullPhrase: 'wear out',
    isCoreBench: false,
    meaningVi: 'làm kiệt sức; dùng đến mòn rách hỏng hẳn',
    spatialLogicVi:
      'WEAR (dùng bào mòn) + OUT (hết sạch độ bền/năng lượng ra ngoài).',
    separability: 'separable',
    formalEquivalent: 'exhaust',
    exampleEn: 'That steep mountain hike completely wore me out.',
    exampleVi: 'Chuyến leo núi dốc đó làm tôi kiệt sức hoàn toàn.',
    pronounTest: {
      correct: 'Three hours of back-to-back calls wore me out.',
      wrong: 'Wore out me.',
      noteVi: 'Separable: "wore me out".',
    },
  },
  {
    id: 'pv-work-out',
    verb: 'work',
    particle: 'out',
    fullPhrase: 'work out',
    isCoreBench: false,
    meaningVi: 'tập thể dục; tính toán tìm giải pháp; diễn tiến tốt đẹp',
    spatialLogicVi:
      'WORK (vận động/xử lý) + OUT (đẩy năng lượng / tìm ra kết quả đẹp).',
    separability: 'separable',
    formalEquivalent: 'exercise / calculate',
    exampleEn: 'Even if plans change, everything tends to work out eventually.',
    exampleVi: 'Dù kế hoạch thay đổi, mọi chuyện cuối cùng thường vẫn ổn thỏa.',
    pronounTest: {
      correct: 'The math puzzle was tricky, but she worked it out.',
      wrong: 'She worked out it.',
      noteVi: 'Khi mang nghĩa "tính ra / giải quyết", tách được: "worked it out".',
    },
  },
];

export const PRONOUN_MAGNET_CHALLENGES: PronounMagnetChallenge[] = [
  {
    id: 'pm-01',
    verb: 'pick',
    particle: 'up',
    pronoun: 'me',
    contextVi: 'Đón tôi ở sân bay lúc 8 giờ tối nhé?',
    correctSlot: 'middle',
    sentenceBefore: 'Could you',
    sentenceAfter: 'at the airport at 8 p.m.?',
    explanationVi:
      '"pick up" là Separable → đại từ "me" BẮT BUỘC hút vào khe giữa: "pick me up" (KHÔNG nói "pick up me").',
  },
  {
    id: 'pm-02',
    verb: 'turn',
    particle: 'on',
    pronoun: 'it',
    contextVi: 'Máy lạnh đang tắt kìa — bật nó lên giúp mình nhé!',
    correctSlot: 'middle',
    sentenceBefore: 'The AC is off — please',
    sentenceAfter: '!',
    explanationVi:
      '"turn on" là Separable → đại từ "it" hút vào khe giữa: "turn it on" (tránh lỗi kinh điển "turn on it").',
  },
  {
    id: 'pm-03',
    verb: 'look',
    particle: 'after',
    pronoun: 'him',
    contextVi: 'Em trai cô ấy bị ốm nên cô ấy ở nhà chăm sóc em.',
    correctSlot: 'after',
    sentenceBefore: 'Her little brother is sick, so she stayed home to',
    sentenceAfter: '.',
    explanationVi:
      '"look after" là Inseparable → hai mảnh dính chặt như nam châm, "him" đứng sau cùng: "look after him" (KHÔNG nói "look him after").',
  },
  {
    id: 'pm-04',
    verb: 'put',
    particle: 'off',
    pronoun: 'it',
    contextVi: 'Hạn nộp bài đã sát nút rồi — đừng trì hoãn nó nữa!',
    correctSlot: 'middle',
    sentenceBefore: 'The deadline is tomorrow — do not',
    sentenceAfter: 'any longer!',
    explanationVi:
      '"put off" (= postpone) là Separable → đại từ "it" kẹp giữa: "put it off".',
  },
  {
    id: 'pm-05',
    verb: 'put',
    particle: 'up with',
    pronoun: 'them',
    contextVi: 'Hàng xóm hay hát karaoke khuya nhưng cả khu đành chịu đựng họ.',
    correctSlot: 'after',
    sentenceBefore: 'The neighbors are noisy, yet everyone tries to',
    sentenceAfter: '.',
    explanationVi:
      'Cụm 3 từ "put up with" KHÔNG BAO GIỜ tách → "them" luôn đứng sau cùng: "put up with them".',
  },
  {
    id: 'pm-06',
    verb: 'call',
    particle: 'off',
    pronoun: 'it',
    contextVi: 'Trời đổ mưa giông nên họ hủy trận đấu bóng.',
    correctSlot: 'middle',
    sentenceBefore: 'The thunder got louder, so the referee had to',
    sentenceAfter: '.',
    explanationVi:
      '"call off" (= cancel) là Separable → kẹp đại từ vào giữa: "call it off".',
  },
  {
    id: 'pm-07',
    verb: 'get',
    particle: 'over',
    pronoun: 'it',
    contextVi: 'Đừng buồn chuyện trượt bài kiểm tra — bạn sẽ sớm vượt qua nó thôi.',
    correctSlot: 'after',
    sentenceBefore: 'Do not feel sad about the test — you will soon',
    sentenceAfter: '.',
    explanationVi:
      '"get over" là Inseparable → "it" bắt buộc đứng sau: "get over it".',
  },
  {
    id: 'pm-08',
    verb: 'figure',
    particle: 'out',
    pronoun: 'it',
    contextVi: 'Câu đố này hơi hóc búa nhưng ta sẽ tìm ra lời giải thôi.',
    correctSlot: 'middle',
    sentenceBefore: 'This puzzle is tricky, but we will',
    sentenceAfter: 'soon.',
    explanationVi:
      '"figure out" là Separable → đại từ "it" luôn hút vào khe giữa: "figure it out".',
  },
  {
    id: 'pm-09',
    verb: 'let',
    particle: 'down',
    pronoun: 'her',
    contextVi: 'Mẹ đặt nhiều niềm tin vào bạn, đừng làm mẹ thất vọng nhé.',
    correctSlot: 'middle',
    sentenceBefore: 'Mom believes in you — promise you will not',
    sentenceAfter: '.',
    explanationVi:
      '"let down" (= disappoint) là Separable → luôn kẹp đại từ ở giữa: "let her down".',
  },
  {
    id: 'pm-10',
    verb: 'run',
    particle: 'into',
    pronoun: 'her',
    contextVi: 'Tôi tình cờ gặp lại cô ấy ở hiệu sách sáng nay.',
    correctSlot: 'after',
    sentenceBefore: 'What a coincidence — I happened to',
    sentenceAfter: 'at the bookshop this morning!',
    explanationVi:
      '"run into" (tình cờ gặp) là Inseparable → đặt đại từ sau cùng: "run into her".',
  },
  {
    id: 'pm-11',
    verb: 'turn',
    particle: 'down',
    pronoun: 'it',
    contextVi: 'Mức lương quá thấp nên anh ấy từ chối lời mời đó.',
    correctSlot: 'middle',
    sentenceBefore: 'The offer did not fit his goals, so he decided to',
    sentenceAfter: '.',
    explanationVi:
      '"turn down" (= decline) là Separable → kẹp đại từ "it" giữa hai mảnh: "turn it down".',
  },
  {
    id: 'pm-12',
    verb: 'look',
    particle: 'up',
    pronoun: 'it',
    contextVi: 'Nếu không chắc phát âm từ này, hãy tra cứu nó trong từ điển.',
    correctSlot: 'middle',
    sentenceBefore: 'If you are unsure about that word,',
    sentenceAfter: 'right away.',
    explanationVi:
      '"look up" (tra cứu) là Separable → "look it up" mới đúng chuẩn bản xứ.',
  },
  {
    id: 'pm-13',
    verb: 'keep',
    particle: 'up with',
    pronoun: 'him',
    contextVi: 'Anh ấy chạy nhanh quá, tôi không thể bắt kịp anh ấy.',
    correctSlot: 'after',
    sentenceBefore: 'He sprints so fast that nobody can',
    sentenceAfter: '.',
    explanationVi:
      'Cụm 3 từ "keep up with" luôn dính liền → đặt "him" sau cùng: "keep up with him".',
  },
  {
    id: 'pm-14',
    verb: 'take',
    particle: 'off',
    pronoun: 'them',
    contextVi: 'Đôi giày của bạn dính đầy bùn kìa — cởi chúng ra ngoài hiên nhé.',
    correctSlot: 'middle',
    sentenceBefore: 'Your boots are muddy — please',
    sentenceAfter: 'at the door.',
    explanationVi:
      '"take off" (cởi đồ) là Separable → đại từ "them" phải vào giữa: "take them off".',
  },
  {
    id: 'pm-15',
    verb: 'give',
    particle: 'up',
    pronoun: 'it',
    contextVi: 'Cà phê tối làm mất ngủ nên tôi đã bỏ nó tháng trước.',
    correctSlot: 'middle',
    sentenceBefore: 'Late-night coffee ruined my sleep, so I had to',
    sentenceAfter: '.',
    explanationVi:
      '"give up" (từ bỏ) là Separable → kẹp "it" vào giữa: "give it up".',
  },
  {
    id: 'pm-16',
    verb: 'sort',
    particle: 'out',
    pronoun: 'it',
    contextVi: 'Cứ yên tâm, bộ phận hỗ trợ sẽ giải quyết ổn thỏa việc đó.',
    correctSlot: 'middle',
    sentenceBefore: 'Do not worry about the invoice — our team will',
    sentenceAfter: 'today.',
    explanationVi:
      '"sort out" (= resolve) là Separable → đại từ "it" kẹp giữa: "sort it out".',
  },
  {
    id: 'pm-17',
    verb: 'come',
    particle: 'up with',
    pronoun: 'it',
    contextVi: 'Ý tưởng xuất sắc quá — ai đã nghĩ ra nó vậy?',
    correctSlot: 'after',
    sentenceBefore: 'That campaign is genius — who managed to',
    sentenceAfter: '?',
    explanationVi:
      'Cụm 3 từ "come up with" không tách → "it" luôn đứng sau cùng.',
  },
  {
    id: 'pm-18',
    verb: 'wear',
    particle: 'out',
    pronoun: 'me',
    contextVi: 'Đi bộ 15 km liên tục làm tôi mệt lử.',
    correctSlot: 'middle',
    sentenceBefore: 'Walking fifteen kilometers in the heat really',
    sentenceAfter: '!',
    explanationVi:
      '"wear out" (làm kiệt sức) là Separable → đại từ "me" kẹp ở giữa: "wore me out" / "wear me out".',
  },
];

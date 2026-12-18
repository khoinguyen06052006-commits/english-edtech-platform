export type IpaPhonemeGroup = 'monophthong' | 'diphthong' | 'consonant';

export interface IpaPhonemeItem {
  id: string;
  symbol: string;
  group: IpaPhonemeGroup;
  anchorWord: string;
  sampleWords: [string, string, string];
  sampleSentence: string;
  articulationVi: string;
  vietnameseTrap: boolean;
  vietnameseTrapNote?: string;
}

export interface MinimalPairItem {
  id: string;
  pairLabel: string;
  wordA: string;
  ipaA: string;
  meaningA: string;
  wordB: string;
  ipaB: string;
  meaningB: string;
  tipVi: string;
}

export interface SilentLetterItem {
  id: string;
  word: string;
  silentIndices: number[];
  ipa: string;
  meaningVi: string;
  ruleTipVi: string;
}

export interface ArticleSoundItem {
  id: string;
  phrase: string;
  correctArticle: 'a' | 'an';
  ipaStart: string;
  meaningVi: string;
  explanationVi: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// 44 Standard English IPA Phonemes (12 Monophthongs + 8 Diphthongs + 24 Consonants)
// ─────────────────────────────────────────────────────────────────────────────

export const IPA_44_PHONEMES: IpaPhonemeItem[] = [
  // 12 MONOPHTHONGS (Nguyên âm đơn)
  {
    id: 'v-iy',
    symbol: '/iː/',
    group: 'monophthong',
    anchorWord: 'sheep',
    sampleWords: ['sheep', 'green', 'leave'],
    sampleSentence: 'Please keep these green leaves clean.',
    articulationVi:
      'Kéo nhẹ hai khóe miệng sang hai bên như đang mỉm cười, đầu lưỡi nâng cao gần vòm miệng và kéo dài âm "i".',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Người Việt hay đọc ngắn giống /ɪ/, làm nhầm "sheep" (cừu) thành "ship" (tàu thủy) hoặc "leave" thành "live".',
  },
  {
    id: 'v-ih',
    symbol: '/ɪ/',
    group: 'monophthong',
    anchorWord: 'ship',
    sampleWords: ['ship', 'sit', 'live'],
    sampleSentence: 'Tim sits still on this big ship.',
    articulationVi:
      'Thả lỏng môi và hàm, lưỡi hơi hạ thấp hơn /iː/, phát ra âm ngắn và dứt khoát nằm giữa "i" và "ê" nhẹ.',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Hay kéo dài quá mức thành /iː/. Hãy nhớ giữ âm thật ngắn, gọn và thả lỏng cơ miệng.',
  },
  {
    id: 'v-uh',
    symbol: '/ʊ/',
    group: 'monophthong',
    anchorWord: 'book',
    sampleWords: ['book', 'good', 'full'],
    sampleSentence: 'Look at that good wooden cookbook.',
    articulationVi:
      'Môi hơi tròn nhưng thả lỏng (không chu mạnh), cuống lưỡi nâng nhẹ, đọc ngắn gọn giữa "u" và "ư".',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Hay nhầm /ʊ/ – /uː/ khiến "full" (đầy) nghe thành "fool" (kẻ ngốc) hoặc "pull" thành "pool".',
  },
  {
    id: 'v-uw',
    symbol: '/uː/',
    group: 'monophthong',
    anchorWord: 'food',
    sampleWords: ['food', 'blue', 'pool'],
    sampleSentence: 'Two blue moons glow above the cool pool.',
    articulationVi:
      'Chu tròn môi rõ rệt về phía trước, nâng phần sau lưỡi cao và kéo dài âm "u" đều hơi.',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Cần chu môi tròn và kéo dài rõ rệt để tách biệt hoàn toàn với /ʊ/ ngắn.',
  },
  {
    id: 'v-eh',
    symbol: '/e/',
    group: 'monophthong',
    anchorWord: 'bed',
    sampleWords: ['bed', 'pen', 'friend'],
    sampleSentence: 'Ten red pens rest next to the bed.',
    articulationVi:
      'Miệng mở vừa phải, môi thoải mái không căng, phát âm "e" ngắn và gọn hơn tiếng Việt một chút.',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Cần phân biệt rõ với âm bẹt /æ/ ("bed" cái giường vs "bad" xấu).',
  },
  {
    id: 'v-schwa',
    symbol: '/ə/',
    group: 'monophthong',
    anchorWord: 'about',
    sampleWords: ['about', 'teacher', 'banana'],
    sampleSentence: 'A famous writer spoke about modern cinema.',
    articulationVi:
      'Âm trung tính lười nhất tiếng Anh (Schwa): thả lỏng hoàn toàn môi, hàm và lưỡi, bật nhẹ tiếng "ơ" rất ngắn ở âm tiết không nhấn.',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Người Việt hay đọc quá rõ từng chữ cái ("ban-a-na") thay vì lướt nhẹ /ə/ ở các âm không nhấn.',
  },
  {
    id: 'v-er',
    symbol: '/ɜː/',
    group: 'monophthong',
    anchorWord: 'bird',
    sampleWords: ['bird', 'work', 'learn'],
    sampleSentence: 'Her first pearl shirt looks superb at work.',
    articulationVi:
      'Hơi hé miệng, kéo dài âm "ơ" trầm; nếu nói giọng Anh–Mỹ thì cuộn nhẹ đầu lưỡi lên phía sau (không chạm vòm miệng).',
    vietnameseTrap: false,
  },
  {
    id: 'v-aw',
    symbol: '/ɔː/',
    group: 'monophthong',
    anchorWord: 'door',
    sampleWords: ['door', 'talk', 'morning'],
    sampleSentence: 'Paul walked along the hall every morning.',
    articulationVi:
      'Tròn môi sâu, hạ hàm vừa phải và kéo dài âm "o" trầm, chắc hơi từ khoang họng.',
    vietnameseTrap: false,
  },
  {
    id: 'v-ae',
    symbol: '/æ/',
    group: 'monophthong',
    anchorWord: 'cat',
    sampleWords: ['cat', 'bad', 'apple'],
    sampleSentence: 'That black cat sat on a flat mat.',
    articulationVi:
      'Mở rộng hàm dưới xuống thấp, kéo nhẹ khóe miệng sang ngang, phát âm lai giữa "a" và "e" (âm "e bẹt").',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Cặp /æ/ – /e/ cực hay nhầm: "bad" (tệ) dễ bị đọc thành "bed" (giường), "man" thành "men".',
  },
  {
    id: 'v-ah',
    symbol: '/ʌ/',
    group: 'monophthong',
    anchorWord: 'cup',
    sampleWords: ['cup', 'sun', 'money'],
    sampleSentence: 'My younger brother runs under the sunny sky.',
    articulationVi:
      'Mở miệng tự nhiên thả lỏng, phát âm giống chữ "ă" ngắn và dứt khoát từ giữa khoang miệng.',
    vietnameseTrap: false,
  },
  {
    id: 'v-aa',
    symbol: '/ɑː/',
    group: 'monophthong',
    anchorWord: 'car',
    sampleWords: ['car', 'father', 'park'],
    sampleSentence: 'Mark parked his dark car near the farm.',
    articulationVi:
      'Hạ sâu hàm dưới, mở rộng khoang họng như khi bác sĩ khám họng, kéo dài âm "a" trầm (giọng Mỹ thêm cuộn lưỡi /r/ nếu có chữ r).',
    vietnameseTrap: false,
  },
  {
    id: 'v-oh',
    symbol: '/ɒ/',
    group: 'monophthong',
    anchorWord: 'hot',
    sampleWords: ['hot', 'clock', 'coffee'],
    sampleSentence: 'Tom got a hot pot of strong coffee.',
    articulationVi:
      'Mở miệng tròn nhẹ, hạ hàm thấp và đọc ngắn gọn chữ "o" (trong Anh–Mỹ âm này thường mở rộng gần /ɑː/).',
    vietnameseTrap: false,
  },

  // 8 DIPHTHONGS (Nguyên âm đôi)
  {
    id: 'd-ia',
    symbol: '/ɪə/',
    group: 'diphthong',
    anchorWord: 'near',
    sampleWords: ['near', 'here', 'clear'],
    sampleSentence: 'We can hear clear music near here.',
    articulationVi:
      'Bắt đầu từ /ɪ/ ngắn rồi trượt mượt về âm trung tính /ə/ (giọng Mỹ sẽ kết thúc bằng độ cuộn lưỡi /ɪr/).',
    vietnameseTrap: false,
  },
  {
    id: 'd-ei',
    symbol: '/eɪ/',
    group: 'diphthong',
    anchorWord: 'day',
    sampleWords: ['day', 'rain', 'make'],
    sampleSentence: 'James made a great cake on a rainy day.',
    articulationVi:
      'Bắt đầu từ /e/ rồi khép nhẹ hàm lướt lên /ɪ/ ("ây"), không đọc cứng thành chữ "ê" đơn.',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Người Việt hay cắt đuôi /ɪ/, đọc "make" thành "mếc" hoặc "day" thành "đê". Nhớ lướt nhẹ lên /ɪ/ cuối âm!',
  },
  {
    id: 'd-ua',
    symbol: '/ʊə/',
    group: 'diphthong',
    anchorWord: 'tour',
    sampleWords: ['tour', 'pure', 'cure'],
    sampleSentence: 'The guided tour explored pure mountain air.',
    articulationVi:
      'Bắt đầu từ /ʊ/ tròn môi nhẹ rồi thả lỏng trượt sang /ə/ (giọng Mỹ cuộn nhẹ /ʊr/).',
    vietnameseTrap: false,
  },
  {
    id: 'd-oi',
    symbol: '/ɔɪ/',
    group: 'diphthong',
    anchorWord: 'boy',
    sampleWords: ['boy', 'voice', 'enjoy'],
    sampleSentence: 'The joyful boy enjoyed a noisy toy.',
    articulationVi:
      'Tròn môi ở /ɔ/ rồi kéo khóe miệng lướt nhanh về /ɪ/ ("oi").',
    vietnameseTrap: false,
  },
  {
    id: 'd-ou',
    symbol: '/əʊ/',
    group: 'diphthong',
    anchorWord: 'go',
    sampleWords: ['go', 'home', 'phone'],
    sampleSentence: 'Please go home slowly along the snowy road.',
    articulationVi:
      'Bắt đầu từ /ə/ (Anh–Anh) hoặc /o/ (Anh–Mỹ) rồi chu môi thu gọn dần về /ʊ/ ("âu").',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Tránh đọc phẳng thành "ô" tiếng Việt ("gô", "hôm"). Hãy chu môi khép nhẹ sang /ʊ/ ở cuối!',
  },
  {
    id: 'd-ea',
    symbol: '/eə/',
    group: 'diphthong',
    anchorWord: 'care',
    sampleWords: ['care', 'chair', 'where'],
    sampleSentence: 'Claire shared a pair of chairs over there.',
    articulationVi:
      'Bắt đầu mở ở /e/ rồi lướt êm về /ə/ (Anh–Mỹ thêm cuộn lưỡi nhẹ /er/).',
    vietnameseTrap: false,
  },
  {
    id: 'd-ai',
    symbol: '/aɪ/',
    group: 'diphthong',
    anchorWord: 'time',
    sampleWords: ['time', 'light', 'smile'],
    sampleSentence: 'Bright stars shine high in the quiet night.',
    articulationVi:
      'Mở rộng miệng ở /a/ rồi nâng hàm và lưỡi lướt mượt sang /ɪ/.',
    vietnameseTrap: false,
  },
  {
    id: 'd-au',
    symbol: '/aʊ/',
    group: 'diphthong',
    anchorWord: 'house',
    sampleWords: ['house', 'sound', 'cloud'],
    sampleSentence: 'Brown clouds float south around our house.',
    articulationVi:
      'Mở rộng miệng ở /a/ rồi khép tròn môi về /ʊ/ ("ao").',
    vietnameseTrap: false,
  },

  // 24 CONSONANTS (Phụ âm)
  {
    id: 'c-p',
    symbol: '/p/',
    group: 'consonant',
    anchorWord: 'pen',
    sampleWords: ['pen', 'paper', 'happy'],
    sampleSentence: 'Peter packed a pink passport in his pocket.',
    articulationVi:
      'Mím chặt hai môi, nén hơi rồi bật mạnh luồng khí ra ngoài (âm vô thanh — đặt tay lên cổ không rung).',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Người Việt hay đọc /p/ không bật hơi giống "b" tiếng Việt. Hãy đặt tờ giấy trước miệng: giấy phải rung khi bật /p/!',
  },
  {
    id: 'c-b',
    symbol: '/b/',
    group: 'consonant',
    anchorWord: 'book',
    sampleWords: ['book', 'bread', 'table'],
    sampleSentence: 'Ben bought big blue berries before breakfast.',
    articulationVi:
      'Khẩu hình giống /p/ (mím hai môi), nhưng rung rõ dây thanh quản khi mở môi (âm hữu thanh).',
    vietnameseTrap: false,
  },
  {
    id: 'c-t',
    symbol: '/t/',
    group: 'consonant',
    anchorWord: 'time',
    sampleWords: ['time', 'table', 'watched'],
    sampleSentence: 'Two tall tourists took the ten o’clock train.',
    articulationVi:
      'Đầu lưỡi chạm phần nướu sau răng cửa trên, nén rồi bật hơi mạnh (vô thanh). Đuôi -ed sau âm vô thanh (/p,k,f,s,ʃ,tʃ/) đọc là /t/!',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Hay quên bật âm cuối /t/ và quên đọc đuôi -ed = /t/ (ví dụ "watched" = /wɒtʃt/, "worked" = /wɜːrkt/).',
  },
  {
    id: 'c-d',
    symbol: '/d/',
    group: 'consonant',
    anchorWord: 'day',
    sampleWords: ['day', 'door', 'played'],
    sampleSentence: 'David decided to drive down by the dock.',
    articulationVi:
      'Đầu lưỡi chạm chân nướu răng trên giống /t/ nhưng rung dây thanh (hữu thanh). Đuôi -ed sau âm hữu thanh đọc là /d/ (played, lived).',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Chú ý bật nhẹ âm cuối /d/ và không thêm nguyên âm "đờ" sau đuôi -ed.',
  },
  {
    id: 'c-ch',
    symbol: '/tʃ/',
    group: 'consonant',
    anchorWord: 'cheese',
    sampleWords: ['cheese', 'chair', 'watch'],
    sampleSentence: 'Charles chose fresh cheese and chocolate chips.',
    articulationVi:
      'Chu môi tròn về trước, đầu lưỡi chặn nướu trên rồi bật hơi ma sát dứt khoát (vô thanh — không rung cổ).',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Người Việt hay đọc nhẹ thành "ch" tiếng Việt không chu môi hoặc lẫn với /dʒ/ ("cheap" vs "jeep").',
  },
  {
    id: 'c-jh',
    symbol: '/dʒ/',
    group: 'consonant',
    anchorWord: 'job',
    sampleWords: ['job', 'juice', 'bridge'],
    sampleSentence: 'Julia enjoys fresh orange juice on the bridge.',
    articulationVi:
      'Khẩu hình chu môi giống hệt /tʃ/, nhưng rung mạnh dây thanh ở cổ họng (hữu thanh).',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Dễ nhầm /dʒ/ với /z/ hoặc /tʃ/ ("jeep" vs "cheap", "age" vs "H"). Hãy chu môi + rung cổ!',
  },
  {
    id: 'c-k',
    symbol: '/k/',
    group: 'consonant',
    anchorWord: 'key',
    sampleWords: ['key', 'coffee', 'back'],
    sampleSentence: 'Kate kept a cool kitchen clean and cozy.',
    articulationVi:
      'Nâng phần cuống lưỡi chạm ngạc mềm phía sau, giữ rồi bật hơi rõ ràng (vô thanh).',
    vietnameseTrap: false,
  },
  {
    id: 'c-g',
    symbol: '/ɡ/',
    group: 'consonant',
    anchorWord: 'go',
    sampleWords: ['go', 'green', 'bag'],
    sampleSentence: 'Grace grew green grapes in her garden.',
    articulationVi:
      'Khẩu hình cuống lưỡi giống /k/, nhưng rung dây thanh quản (hữu thanh).',
    vietnameseTrap: false,
  },
  {
    id: 'c-f',
    symbol: '/f/',
    group: 'consonant',
    anchorWord: 'fish',
    sampleWords: ['fish', 'coffee', 'leaf'],
    sampleSentence: 'Five friendly foxes found fresh fruit.',
    articulationVi:
      'Răng cửa hàm trên chạm nhẹ vào mặt trong môi dưới, thổi hơi qua khe hở (vô thanh).',
    vietnameseTrap: false,
  },
  {
    id: 'c-v',
    symbol: '/v/',
    group: 'consonant',
    anchorWord: 'van',
    sampleWords: ['van', 'voice', 'five'],
    sampleSentence: 'Victor visited a very vivid valley.',
    articulationVi:
      'Răng trên chạm nhẹ môi dưới giống /f/, đồng thời rung dây thanh quản rõ rệt (hữu thanh).',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Tránh bỏ âm cuối /v/ ("five", "love") hoặc đọc nhầm sang /w/ ("vest" vs "west").',
  },
  {
    id: 'c-th',
    symbol: '/θ/',
    group: 'consonant',
    anchorWord: 'think',
    sampleWords: ['think', 'three', 'thank'],
    sampleSentence: 'I think three thousand athletes finished the path.',
    articulationVi:
      'Đưa nhẹ đầu lưỡi ra giữa hai hàm răng trên và dưới, thổi luồng hơi êm ra ngoài (KHÔNG rung cổ, KHÔNG đọc thành "thờ").',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Bẫy kinh điển số 1 của người Việt! Nếu không đặt lưỡi giữa hai răng, "three" sẽ nghe thành "tree" và "think" thành "sink".',
  },
  {
    id: 'c-dh',
    symbol: '/ð/',
    group: 'consonant',
    anchorWord: 'this',
    sampleWords: ['this', 'mother', 'breathe'],
    sampleSentence: 'This smooth leather belongs to my brother.',
    articulationVi:
      'Đặt đầu lưỡi giữa hai hàm răng giống /θ/, nhưng rung rõ dây thanh quản ở cổ (hữu thanh).',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Người Việt hay thay /ð/ bằng chữ "d/đ" ("they" nghe thành "day"). Nhớ thè nhẹ đầu lưỡi giữa hai răng!',
  },
  {
    id: 'c-s',
    symbol: '/s/',
    group: 'consonant',
    anchorWord: 'sun',
    sampleWords: ['sun', 'city', 'books'],
    sampleSentence: 'Six silver spoons sit beside six cups.',
    articulationVi:
      'Khép gần hai hàm răng, đầu lưỡi gần nướu trên, thổi luồng khí mảnh sắc gọn (vô thanh). Đuôi -s sau âm vô thanh (/p,t,k,f,θ/) đọc là /s/!',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Hay bị quên âm cuối -s số nhiều/chia động từ hoặc bị lẫn với /ʃ/ ("see" vs "she").',
  },
  {
    id: 'c-z',
    symbol: '/z/',
    group: 'consonant',
    anchorWord: 'zoo',
    sampleWords: ['zoo', 'music', 'dogs'],
    sampleSentence: 'Zebras graze lazily in the cozy zoo.',
    articulationVi:
      'Vị trí răng lưỡi giống /s/ nhưng rung rõ dây thanh như tiếng ong kêu "z-z-z". Đuôi -s sau nguyên âm & phụ âm hữu thanh đọc là /z/ (dogs, plays)!',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Nhiều bạn đọc mọi chữ "s" cuối thành /s/ vô thanh. Thực tế "is, his, music, plays, dogs" đều kết thúc bằng /z/ hữu thanh!',
  },
  {
    id: 'c-sh',
    symbol: '/ʃ/',
    group: 'consonant',
    anchorWord: 'she',
    sampleWords: ['she', 'shop', 'english'],
    sampleSentence: 'She sells shiny shells near the shore.',
    articulationVi:
      'Chu tròn môi rõ về phía trước, nâng mặt lưỡi gần vòm miệng và thổi luồng hơi dày như khi ra hiệu im lặng "suỵt!" (vô thanh).',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Cặp /ʃ/ – /s/ cực dễ nhầm: "she" vs "see", "wash" vs "watch", "English" cần chu môi ở âm cuối /ʃ/.',
  },
  {
    id: 'c-zh',
    symbol: '/ʒ/',
    group: 'consonant',
    anchorWord: 'vision',
    sampleWords: ['vision', 'measure', 'usually'],
    sampleSentence: 'She usually enjoys television at leisure.',
    articulationVi:
      'Chu môi giống hệt /ʃ/ nhưng rung đều dây thanh quản (hữu thanh). Thường gặp trong "-sion", "-sure".',
    vietnameseTrap: false,
  },
  {
    id: 'c-m',
    symbol: '/m/',
    group: 'consonant',
    anchorWord: 'moon',
    sampleWords: ['moon', 'morning', 'time'],
    sampleSentence: 'Many warm moments make mornings memorable.',
    articulationVi:
      'Khép kín hai môi, rung dây thanh và đẩy luồng hơi thoát êm qua khoang mũi.',
    vietnameseTrap: false,
  },
  {
    id: 'c-n',
    symbol: '/n/',
    group: 'consonant',
    anchorWord: 'name',
    sampleWords: ['name', 'night', 'sunny'],
    sampleSentence: 'Nine new notebooks sit near the window.',
    articulationVi:
      'Chạm đầu lưỡi vào nướu sau răng trên, rung dây thanh và dẫn hơi ra qua mũi.',
    vietnameseTrap: false,
  },
  {
    id: 'c-ng',
    symbol: '/ŋ/',
    group: 'consonant',
    anchorWord: 'sing',
    sampleWords: ['sing', 'morning', 'think'],
    sampleSentence: 'Young singers bring relaxing spring songs.',
    articulationVi:
      'Nâng phần cuống lưỡi chạm ngạc mềm, phát âm mũi giống "ng" cuối nhưng không bật chữ "g" cứng.',
    vietnameseTrap: false,
  },
  {
    id: 'c-h',
    symbol: '/h/',
    group: 'consonant',
    anchorWord: 'house',
    sampleWords: ['house', 'happy', 'hello'],
    sampleSentence: 'Hannah has a happy home high on the hill.',
    articulationVi:
      'Mở nhẹ khoang họng và thở luồng khí ấm nhẹ ra ngoài không rung dây thanh.',
    vietnameseTrap: false,
  },
  {
    id: 'c-l',
    symbol: '/l/',
    group: 'consonant',
    anchorWord: 'light',
    sampleWords: ['light', 'love', 'call'],
    sampleSentence: 'Lily slowly lit a little lantern by the lake.',
    articulationVi:
      'Đầu lưỡi chạm chắc chân răng cửa trên; ở cuối từ ("call", "full"), nâng nhẹ cuống lưỡi tạo âm Dark L trầm ấm.',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Cần phân biệt rõ /l/ (đầu lưỡi chạm nướu trên) với /r/ (lưỡi cuộn không chạm) và đừng bỏ âm Dark L cuối từ ("cool", "table").',
  },
  {
    id: 'c-r',
    symbol: '/r/',
    group: 'consonant',
    anchorWord: 'right',
    sampleWords: ['right', 'rain', 'red'],
    sampleSentence: 'Ryan ran rapidly through the rainy road.',
    articulationVi:
      'Chu nhẹ môi, cuộn đầu lưỡi cong về phía sau nhưng TUYỆT ĐỐI không chạm vòm miệng hay rung rờ như tiếng Việt.',
    vietnameseTrap: true,
    vietnameseTrapNote:
      'Không rung lưỡi thành "rờ" cứng; hãy giữ đầu lưỡi lơ lửng trong khoang miệng để tách biệt /r/ với /l/.',
  },
  {
    id: 'c-w',
    symbol: '/w/',
    group: 'consonant',
    anchorWord: 'water',
    sampleWords: ['water', 'west', 'window'],
    sampleSentence: 'Warm winds whisper across western woods.',
    articulationVi:
      'Chu tròn hai môi thật gọn như sắp huýt sáo rồi mở nhanh sang nguyên âm kế tiếp (răng KHÔNG chạm môi).',
    vietnameseTrap: false,
  },
  {
    id: 'c-j',
    symbol: '/j/',
    group: 'consonant',
    anchorWord: 'yes',
    sampleWords: ['yes', 'yellow', 'university'],
    sampleSentence: 'Young students use yellow notebooks every year.',
    articulationVi:
      'Nâng phần giữa lưỡi gần vòm cứng, lướt nhanh sang nguyên âm sau giống âm "d/i" nhẹ (lưu ý: "university" bắt đầu bằng phụ âm /j/!).',
    vietnameseTrap: false,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Tab 2: 28 Minimal Pairs (>= 25 pairs)
// ─────────────────────────────────────────────────────────────────────────────

export const MINIMAL_PAIRS_BANK: MinimalPairItem[] = [
  {
    id: 'mp-1',
    pairLabel: '/ɪ/ vs /iː/',
    wordA: 'ship',
    ipaA: '/ʃɪp/',
    meaningA: 'con tàu',
    wordB: 'sheep',
    ipaB: '/ʃiːp/',
    meaningB: 'con cừu',
    tipVi: 'ship ngắn gọn, thả lỏng; sheep kéo dài và mỉm cười nhẹ.',
  },
  {
    id: 'mp-2',
    pairLabel: '/æ/ vs /e/',
    wordA: 'bad',
    ipaA: '/bæd/',
    meaningA: 'tệ, xấu',
    wordB: 'bed',
    ipaB: '/bed/',
    meaningB: 'cái giường',
    tipVi: 'bad mở hàm rộng (âm e bẹt); bed mở miệng vừa, ngắn gọn.',
  },
  {
    id: 'mp-3',
    pairLabel: '/θ/ vs /t/',
    wordA: 'three',
    ipaA: '/θriː/',
    meaningA: 'số 3',
    wordB: 'tree',
    ipaB: '/triː/',
    meaningB: 'cái cây',
    tipVi: 'three thè nhẹ đầu lưỡi thổi hơi; tree bật đầu lưỡi từ nướu trên.',
  },
  {
    id: 'mp-4',
    pairLabel: '/l/ vs /r/',
    wordA: 'light',
    ipaA: '/laɪt/',
    meaningA: 'ánh sáng',
    wordB: 'right',
    ipaB: '/raɪt/',
    meaningB: 'đúng / bên phải',
    tipVi: 'light đặt đầu lưỡi chạm nướu; right chu môi nhẹ và cuộn lưỡi không chạm.',
  },
  {
    id: 'mp-5',
    pairLabel: '/f/ vs /v/',
    wordA: 'fan',
    ipaA: '/fæn/',
    meaningA: 'cái quạt / người hâm mộ',
    wordB: 'van',
    ipaB: '/væn/',
    meaningB: 'xe tải nhỏ',
    tipVi: 'fan vô thanh chỉ thổi hơi; van rung rõ dây thanh ở cổ.',
  },
  {
    id: 'mp-6',
    pairLabel: '/k/ vs /ɡ/',
    wordA: 'coat',
    ipaA: '/kəʊt/',
    meaningA: 'áo khoác',
    wordB: 'goat',
    ipaB: '/ɡəʊt/',
    meaningB: 'con dê',
    tipVi: 'coat bật luồng hơi mạnh vô thanh; goat rung dây thanh.',
  },
  {
    id: 'mp-7',
    pairLabel: '/æ/ vs /ʌ/',
    wordA: 'cap',
    ipaA: '/kæp/',
    meaningA: 'mũ lưỡi trai',
    wordB: 'cup',
    ipaB: '/kʌp/',
    meaningB: 'cái cốc',
    tipVi: 'cap kéo ngang miệng /æ/; cup thả lỏng ngắn gọn /ʌ/.',
  },
  {
    id: 'mp-8',
    pairLabel: '/θ/ vs /s/',
    wordA: 'think',
    ipaA: '/θɪŋk/',
    meaningA: 'suy nghĩ',
    wordB: 'sink',
    ipaB: '/sɪŋk/',
    meaningB: 'bồn rửa / chìm',
    tipVi: 'think đưa lưỡi giữa hai răng thổi êm; sink rít gió sắc qua răng.',
  },
  {
    id: 'mp-9',
    pairLabel: '/v/ vs /w/',
    wordA: 'vest',
    ipaA: '/vest/',
    meaningA: 'áo ghi-lê',
    wordB: 'west',
    ipaB: '/west/',
    meaningB: 'hướng tây',
    tipVi: 'vest răng trên chạm môi dưới; west chu tròn hai môi.',
  },
  {
    id: 'mp-10',
    pairLabel: '/ɪ/ vs /iː/',
    wordA: 'sit',
    ipaA: '/sɪt/',
    meaningA: 'ngồi',
    wordB: 'seat',
    ipaB: '/siːt/',
    meaningB: 'chỗ ngồi',
    tipVi: 'sit ngắn dứt khoát; seat kéo dài rõ ràng.',
  },
  {
    id: 'mp-11',
    pairLabel: '/ʊ/ vs /uː/',
    wordA: 'full',
    ipaA: '/fʊl/',
    meaningA: 'đầy, no',
    wordB: 'fool',
    ipaB: '/fuːl/',
    meaningB: 'kẻ ngốc',
    tipVi: 'full môi thả lỏng, âm ngắn; fool chu môi tròn kéo dài.',
  },
  {
    id: 'mp-12',
    pairLabel: '/ɪ/ vs /iː/',
    wordA: 'live',
    ipaA: '/lɪv/',
    meaningA: 'sống',
    wordB: 'leave',
    ipaB: '/liːv/',
    meaningB: 'rời đi',
    tipVi: 'live ngắn /ɪ/; leave dài /iː/.',
  },
  {
    id: 'mp-13',
    pairLabel: '/tʃ/ vs /dʒ/',
    wordA: 'cheap',
    ipaA: '/tʃiːp/',
    meaningA: 'rẻ tiền',
    wordB: 'jeep',
    ipaB: '/dʒiːp/',
    meaningB: 'xe jeep',
    tipVi: 'cheap bật hơi vô thanh; jeep rung mạnh dây thanh.',
  },
  {
    id: 'mp-14',
    pairLabel: '/ʃ/ vs /s/',
    wordA: 'she',
    ipaA: '/ʃiː/',
    meaningA: 'cô ấy',
    wordB: 'see',
    ipaB: '/siː/',
    meaningB: 'nhìn thấy',
    tipVi: 'she chu môi thổi hơi dày; see môi dẹt thổi mảnh.',
  },
  {
    id: 'mp-15',
    pairLabel: '/ð/ vs /d/',
    wordA: 'they',
    ipaA: '/ðeɪ/',
    meaningA: 'họ',
    wordB: 'day',
    ipaB: '/deɪ/',
    meaningB: 'ngày',
    tipVi: 'they đặt đầu lưỡi giữa hai răng; day bật từ chân nướu.',
  },
  {
    id: 'mp-16',
    pairLabel: '/p/ vs /b/',
    wordA: 'pat',
    ipaA: '/pæt/',
    meaningA: 'vỗ nhẹ',
    wordB: 'bat',
    ipaB: '/bæt/',
    meaningB: 'con dơi / gậy bóng chày',
    tipVi: 'pat bật luồng hơi rõ; bat rung dây thanh ngay khi mở môi.',
  },
  {
    id: 'mp-17',
    pairLabel: '/s/ vs /z/',
    wordA: 'rice',
    ipaA: '/raɪs/',
    meaningA: 'gạo, cơm',
    wordB: 'rise',
    ipaB: '/raɪz/',
    meaningB: 'tăng lên, mọc lên',
    tipVi: 'rice kết thúc bằng /s/ sắc ngắn; rise kéo dài nguyên âm hơn và kết thúc rung /z/.',
  },
  {
    id: 'mp-18',
    pairLabel: '/ʊ/ vs /uː/',
    wordA: 'pull',
    ipaA: '/pʊl/',
    meaningA: 'kéo',
    wordB: 'pool',
    ipaB: '/puːl/',
    meaningB: 'hồ bơi',
    tipVi: 'pull ngắn gọn; pool chu môi kéo dài.',
  },
  {
    id: 'mp-19',
    pairLabel: '/æ/ vs /e/',
    wordA: 'man',
    ipaA: '/mæn/',
    meaningA: 'người đàn ông (số ít)',
    wordB: 'men',
    ipaB: '/men/',
    meaningB: 'những người đàn ông',
    tipVi: 'man hạ hàm mở rộng /æ/; men khép miệng gọn hơn /e/.',
  },
  {
    id: 'mp-20',
    pairLabel: '/tʃ/ vs /ʃ/',
    wordA: 'watch',
    ipaA: '/wɒtʃ/',
    meaningA: 'xem / đồng hồ',
    wordB: 'wash',
    ipaB: '/wɒʃ/',
    meaningB: 'rửa, giặt',
    tipVi: 'watch có cú chặn-bật sắc /tʃ/ ở cuối; wash là luồng hơi xì êm /ʃ/.',
  },
  {
    id: 'mp-21',
    pairLabel: '/θ/ vs /s/',
    wordA: 'path',
    ipaA: '/pɑːθ/',
    meaningA: 'con đường mòn',
    wordB: 'pass',
    ipaB: '/pɑːs/',
    meaningB: 'đi qua / vượt qua',
    tipVi: 'Chú ý âm cuối: path đưa lưỡi ra giữa răng; pass rít gió sau răng.',
  },
  {
    id: 'mp-22',
    pairLabel: '/l/ vs /r/',
    wordA: 'glass',
    ipaA: '/ɡlɑːs/',
    meaningA: 'ly thủy tinh',
    wordB: 'grass',
    ipaB: '/ɡrɑːs/',
    meaningB: 'bãi cỏ',
    tipVi: 'Cụm phụ âm /gl/ chạm lưỡi nướu vs /gr/ cuộn lưỡi.',
  },
  {
    id: 'mp-23',
    pairLabel: '/æ/ vs /ʌ/',
    wordA: 'hat',
    ipaA: '/hæt/',
    meaningA: 'cái mũ',
    wordB: 'hut',
    ipaB: '/hʌt/',
    meaningB: 'túp lều',
    tipVi: 'hat bẹt ngang miệng; hut thả lỏng ngắn.',
  },
  {
    id: 'mp-24',
    pairLabel: '/p/ vs /b/',
    wordA: 'pin',
    ipaA: '/pɪn/',
    meaningA: 'cái ghim',
    wordB: 'bin',
    ipaB: '/bɪn/',
    meaningB: 'thùng rác',
    tipVi: 'pin bật hơi mạnh; bin rung dây thanh.',
  },
  {
    id: 'mp-25',
    pairLabel: '/s/ vs /z/',
    wordA: 'sip',
    ipaA: '/sɪp/',
    meaningA: 'nhấp một ngụm',
    wordB: 'zip',
    ipaB: '/zɪp/',
    meaningB: 'khóa kéo',
    tipVi: 'sip vô thanh; zip rung cổ như tiếng ong.',
  },
  {
    id: 'mp-26',
    pairLabel: '/ɪ/ vs /iː/',
    wordA: 'fill',
    ipaA: '/fɪl/',
    meaningA: 'làm đầy, điền vào',
    wordB: 'feel',
    ipaB: '/fiːl/',
    meaningB: 'cảm thấy',
    tipVi: 'fill ngắn /ɪ/; feel kéo dài /iː/.',
  },
  {
    id: 'mp-27',
    pairLabel: '/tʃ/ vs /dʒ/',
    wordA: 'chin',
    ipaA: '/tʃɪn/',
    meaningA: 'cái cằm',
    wordB: 'gin',
    ipaB: '/dʒɪn/',
    meaningB: 'rượu gin',
    tipVi: 'chin vô thanh sắc gọn; gin hữu thanh rung cổ.',
  },
  {
    id: 'mp-28',
    pairLabel: '/ð/ vs /d/',
    wordA: 'breathe',
    ipaA: '/briːð/',
    meaningA: 'hít thở',
    wordB: 'breed',
    ipaB: '/briːd/',
    meaningB: 'giống loài / gây giống',
    tipVi: 'breathe kết thúc bằng luồng rung khe lưỡi /ð/; breed kết thúc bật /d/.',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Tab 3A: 28 Silent Letter Traps (>= 25 words)
// ─────────────────────────────────────────────────────────────────────────────

export const SILENT_LETTER_ITEMS: SilentLetterItem[] = [
  { id: 'sl-1', word: 'island', silentIndices: [1], ipa: '/ˈaɪlənd/', meaningVi: 'hòn đảo', ruleTipVi: 'Chữ "s" hoàn toàn câm — đọc là /ˈaɪlənd/, không đọc "ai-s-lân"!' },
  { id: 'sl-2', word: 'debt', silentIndices: [2], ipa: '/det/', meaningVi: 'món nợ', ruleTipVi: 'Chữ "b" đứng trước "t" bị câm (tương tự doubt, subtle).' },
  { id: 'sl-3', word: 'receipt', silentIndices: [5], ipa: '/rɪˈsiːt/', meaningVi: 'hóa đơn, biên lai', ruleTipVi: 'Chữ "p" đứng trước "t" bị câm — đọc gọn /rɪˈsiːt/.' },
  { id: 'sl-4', word: 'psychology', silentIndices: [0], ipa: '/saɪˈkɒlədʒi/', meaningVi: 'tâm lý học', ruleTipVi: 'Cụm "ps-" đầu từ gốc Hy Lạp luôn câm chữ "p".' },
  { id: 'sl-5', word: 'salmon', silentIndices: [2], ipa: '/ˈsæmən/', meaningVi: 'cá hồi', ruleTipVi: 'Chữ "l" trong salmon hoàn toàn câm — đọc là /ˈsæmən/.' },
  { id: 'sl-6', word: 'Wednesday', silentIndices: [3], ipa: '/ˈwenzdeɪ/', meaningVi: 'thứ Tư', ruleTipVi: 'Chữ "d" đầu tiên bị câm khi đọc tự nhiên (/ˈwenzdeɪ/).' },
  { id: 'sl-7', word: 'knife', silentIndices: [0], ipa: '/naɪf/', meaningVi: 'con dao', ruleTipVi: 'Cụm "kn-" đầu từ luôn câm chữ "k" (know, knee, knock).' },
  { id: 'sl-8', word: 'honest', silentIndices: [0], ipa: '/ˈɒnɪst/', meaningVi: 'trung thực', ruleTipVi: 'Chữ "h" đầu từ câm nên đi với mạo từ "an honest...".' },
  { id: 'sl-9', word: 'hour', silentIndices: [0], ipa: '/aʊə/', meaningVi: 'giờ đồng hồ', ruleTipVi: 'Chữ "h" câm, đọc đồng âm với "our" (/aʊə/).' },
  { id: 'sl-10', word: 'castle', silentIndices: [3], ipa: '/ˈkɑːsəl/', meaningVi: 'lâu đài', ruleTipVi: 'Cụm "-stle" luôn câm chữ "t" (whistle, wrestle, hustle).' },
  { id: 'sl-11', word: 'listen', silentIndices: [3], ipa: '/ˈlɪsən/', meaningVi: 'lắng nghe', ruleTipVi: 'Cụm "-sten" thường câm chữ "t" (fasten, soften, often).' },
  { id: 'sl-12', word: 'autumn', silentIndices: [5], ipa: '/ˈɔːtəm/', meaningVi: 'mùa thu', ruleTipVi: 'Cụm "-mn" ở cuối từ luôn câm chữ "n" (column, hymn, solemn).' },
  { id: 'sl-13', word: 'doubt', silentIndices: [3], ipa: '/daʊt/', meaningVi: 'nghi ngờ', ruleTipVi: 'Chữ "b" trước "t" hoàn toàn câm — đọc là /daʊt/.' },
  { id: 'sl-14', word: 'column', silentIndices: [5], ipa: '/ˈkɒləm/', meaningVi: 'cột (báo, kiến trúc)', ruleTipVi: 'Chữ "n" cuối trong "-mn" bị câm.' },
  { id: 'sl-15', word: 'foreign', silentIndices: [5], ipa: '/ˈfɒrən/', meaningVi: 'nước ngoài', ruleTipVi: 'Cụm "-gn" cuối từ luôn câm chữ "g" (design, sign, campaign).' },
  { id: 'sl-16', word: 'subtle', silentIndices: [2], ipa: '/ˈsʌtəl/', meaningVi: 'tinh tế, phảng phất', ruleTipVi: 'Chữ "b" trước "t" câm hoàn toàn (/ˈsʌtəl/).' },
  { id: 'sl-17', word: 'sword', silentIndices: [1], ipa: '/sɔːd/', meaningVi: 'thanh kiếm', ruleTipVi: 'Chữ "w" câm — đọc là /sɔːd/, không đọc "sờ-uốt"!' },
  { id: 'sl-18', word: 'plumber', silentIndices: [4], ipa: '/ˈplʌmə/', meaningVi: 'thợ sửa ống nước', ruleTipVi: 'Chữ "b" sau "m" ở gốc từ "plumb" luôn câm.' },
  { id: 'sl-19', word: 'cupboard', silentIndices: [2], ipa: '/ˈkʌbəd/', meaningVi: 'tủ chén, tủ bát', ruleTipVi: 'Chữ "p" biến mất khi đọc liền thành /ˈkʌbəd/.' },
  { id: 'sl-20', word: 'muscle', silentIndices: [3], ipa: '/ˈmʌsəl/', meaningVi: 'cơ bắp', ruleTipVi: 'Chữ "c" sau "s" bị câm — đọc gọn /ˈmʌsəl/.' },
  { id: 'sl-21', word: 'thumb', silentIndices: [4], ipa: '/θʌm/', meaningVi: 'ngón tay cái', ruleTipVi: 'Cụm "-mb" cuối từ luôn câm chữ "b" (climb, lamb, comb).' },
  { id: 'sl-22', word: 'wrist', silentIndices: [0], ipa: '/rɪst/', meaningVi: 'cổ tay', ruleTipVi: 'Cụm "wr-" đầu từ luôn câm chữ "w" (write, wrong, wrap).' },
  { id: 'sl-23', word: 'aisle', silentIndices: [2], ipa: '/aɪl/', meaningVi: 'lối đi (máy bay/siêu thị)', ruleTipVi: 'Chữ "s" câm hoàn toàn — đọc là /aɪl/ giống "I’ll".' },
  { id: 'sl-24', word: 'mortgage', silentIndices: [3], ipa: '/ˈmɔːɡɪdʒ/', meaningVi: 'khoản vay thế chấp', ruleTipVi: 'Chữ "t" ở giữa bị câm — đọc là /ˈmɔːɡɪdʒ/.' },
  { id: 'sl-25', word: 'ballet', silentIndices: [5], ipa: '/ˈbæleɪ/', meaningVi: 'múa ba-lê', ruleTipVi: 'Từ mượn tiếng Pháp kết thúc bằng "-et" thường câm chữ "t" (buffet, gourmet).' },
  { id: 'sl-26', word: 'champagne', silentIndices: [6], ipa: '/ʃæmˈpeɪn/', meaningVi: 'rượu sâm-panh', ruleTipVi: 'Chữ "g" trong "-gne" câm, đọc /ʃæmˈpeɪn/.' },
  { id: 'sl-27', word: 'whistle', silentIndices: [4], ipa: '/ˈwɪsəl/', meaningVi: 'cái còi / huýt sáo', ruleTipVi: 'Chữ "t" trong "-stle" hoàn toàn câm.' },
  { id: 'sl-28', word: 'pneumonia', silentIndices: [0], ipa: '/njuːˈməʊniə/', meaningVi: 'bệnh viêm phổi', ruleTipVi: 'Cụm "pn-" đầu từ gốc Hy Lạp câm chữ "p".' },
];

// ─────────────────────────────────────────────────────────────────────────────
// Tab 3B: 28 Tricky `a / an` By Sound Items (>= 25 items)
// ─────────────────────────────────────────────────────────────────────────────

export const A_AN_SOUND_ITEMS: ArticleSoundItem[] = [
  { id: 'an-1', phrase: 'university', correctArticle: 'a', ipaStart: '/ˌjuːnɪˈvɜːsəti/', meaningVi: 'một trường đại học', explanationVi: 'Bắt đầu bằng phụ âm /j/ ("yu"), KHÔNG phải nguyên âm → dùng "a university".' },
  { id: 'an-2', phrase: 'hour', correctArticle: 'an', ipaStart: '/aʊə/', meaningVi: 'một giờ đồng hồ', explanationVi: 'Chữ "h" câm nên âm đầu là nguyên âm /aʊ/ → dùng "an hour".' },
  { id: 'an-3', phrase: 'MBA degree', correctArticle: 'an', ipaStart: '/ˌem.biːˈeɪ/', meaningVi: 'một bằng MBA', explanationVi: 'Chữ cái "M" đọc là /em/ (bắt đầu bằng nguyên âm /e/) → dùng "an MBA".' },
  { id: 'an-4', phrase: 'X-ray scan', correctArticle: 'an', ipaStart: '/ˈeks.reɪ/', meaningVi: 'một phim chụp X-quang', explanationVi: 'Chữ "X" đọc là /eks/ (bắt đầu bằng nguyên âm /e/) → dùng "an X-ray".' },
  { id: 'an-5', phrase: 'one-way street', correctArticle: 'a', ipaStart: '/ˌwʌnˈweɪ/', meaningVi: 'một con đường một chiều', explanationVi: '"One" đọc bắt đầu bằng phụ âm /w/ ("wʌn") → dùng "a one-way street".' },
  { id: 'an-6', phrase: 'European city', correctArticle: 'a', ipaStart: '/ˌjʊərəˈpiːən/', meaningVi: 'một thành phố châu Âu', explanationVi: '"European" bắt đầu bằng âm phụ âm /j/ → dùng "a European city".' },
  { id: 'an-7', phrase: 'honest person', correctArticle: 'an', ipaStart: '/ˈɒnɪst/', meaningVi: 'một người trung thực', explanationVi: 'Chữ "h" câm, phát âm từ nguyên âm /ɒ/ → dùng "an honest person".' },
  { id: 'an-8', phrase: 'uniform', correctArticle: 'a', ipaStart: '/ˈjuːnɪfɔːm/', meaningVi: 'một bộ đồng phục', explanationVi: 'Bắt đầu bằng âm /j/ ("juː") → dùng "a uniform".' },
  { id: 'an-9', phrase: 'FBI agent', correctArticle: 'an', ipaStart: '/ˌef.biːˈaɪ/', meaningVi: 'một đặc vụ FBI', explanationVi: 'Chữ "F" đọc là /ef/ (nguyên âm /e/) → dùng "an FBI agent".' },
  { id: 'an-10', phrase: 'umbrella', correctArticle: 'an', ipaStart: '/ʌmˈbrelə/', meaningVi: 'một chiếc ô', explanationVi: 'Bắt đầu bằng nguyên âm /ʌ/ (khác với university /j/) → dùng "an umbrella".' },
  { id: 'an-11', phrase: 'useful tool', correctArticle: 'a', ipaStart: '/ˈjuːsfəl/', meaningVi: 'một công cụ hữu ích', explanationVi: '"Useful" phát âm bắt đầu bằng /j/ → dùng "a useful tool".' },
  { id: 'an-12', phrase: 'heir to the throne', correctArticle: 'an', ipaStart: '/eə/', meaningVi: 'người thừa kế ngai vàng', explanationVi: 'Chữ "h" câm, đọc giống "air" (/eə/) → dùng "an heir".' },
  { id: 'an-13', phrase: 'unique opportunity', correctArticle: 'a', ipaStart: '/juːˈniːk/', meaningVi: 'một cơ hội độc nhất', explanationVi: 'Bắt đầu bằng phụ âm /j/ → dùng "a unique opportunity".' },
  { id: 'an-14', phrase: 'MP3 player', correctArticle: 'an', ipaStart: '/ˌem.piːˈθriː/', meaningVi: 'một máy nghe nhạc MP3', explanationVi: 'Chữ "M" đọc là /em/ (mở đầu bằng nguyên âm /e/) → dùng "an MP3".' },
  { id: 'an-15', phrase: 'SOS signal', correctArticle: 'an', ipaStart: '/ˌes.əʊˈes/', meaningVi: 'một tín hiệu cầu cứu SOS', explanationVi: 'Chữ "S" đọc là /es/ (nguyên âm /e/) → dùng "an SOS signal".' },
  { id: 'an-16', phrase: 'union leader', correctArticle: 'a', ipaStart: '/ˈjuːnjən/', meaningVi: 'một lãnh đạo công đoàn', explanationVi: '"Union" bắt đầu bằng phụ âm /j/ → dùng "a union leader".' },
  { id: 'an-17', phrase: 'honorable mention', correctArticle: 'an', ipaStart: '/ˈɒnərəbəl/', meaningVi: 'giải khuyến khích / tuyên dương', explanationVi: 'Chữ "h" câm, bắt đầu bằng /ɒ/ → dùng "an honorable mention".' },
  { id: 'an-18', phrase: 'one-hour flight', correctArticle: 'a', ipaStart: '/ˌwʌnˈaʊə/', meaningVi: 'một chuyến bay kéo dài 1 tiếng', explanationVi: 'Từ ngay sau mạo từ là "one" (/wʌn/ — phụ âm /w/) → dùng "a one-hour flight".' },
  { id: 'an-19', phrase: 'LED screen', correctArticle: 'an', ipaStart: '/ˌel.iːˈdiː/', meaningVi: 'một màn hình LED', explanationVi: 'Khi đọc tách chữ cái "L-E-D" (/el/), bắt đầu bằng nguyên âm /e/ → dùng "an LED screen".' },
  { id: 'an-20', phrase: 'HTML element', correctArticle: 'an', ipaStart: '/ˌeɪtʃ.tiː.emˈel/', meaningVi: 'một phần tử HTML', explanationVi: 'Chữ "H" đọc là /eɪtʃ/ (nguyên âm đôi /eɪ/) → dùng "an HTML element".' },
  { id: 'an-21', phrase: 'euro coin', correctArticle: 'a', ipaStart: '/ˈjʊərəʊ/', meaningVi: 'một đồng xu euro', explanationVi: '"Euro" bắt đầu bằng âm /j/ → dùng "a euro coin".' },
  { id: 'an-22', phrase: 'RSVP card', correctArticle: 'an', ipaStart: '/ˌɑːr.es.viːˈpiː/', meaningVi: 'một thiệp xác nhận tham dự', explanationVi: 'Chữ "R" đọc là /ɑːr/ (bắt đầu bằng nguyên âm /ɑː/) → dùng "an RSVP card".' },
  { id: 'an-23', phrase: 'user account', correctArticle: 'a', ipaStart: '/ˈjuːzə/', meaningVi: 'một tài khoản người dùng', explanationVi: '"User" bắt đầu bằng /j/ → dùng "a user account".' },
  { id: 'an-24', phrase: 'NFL player', correctArticle: 'an', ipaStart: '/ˌen.efˈel/', meaningVi: 'một cầu thủ giải NFL', explanationVi: 'Chữ "N" đọc là /en/ (nguyên âm /e/) → dùng "an NFL player".' },
  { id: 'an-25', phrase: 'ukulele song', correctArticle: 'a', ipaStart: '/ˌjuːkəˈleɪli/', meaningVi: 'một bài hát đàn ukulele', explanationVi: '"Ukulele" bắt đầu bằng âm /j/ → dùng "a ukulele song".' },
  { id: 'an-26', phrase: 'unusual story', correctArticle: 'an', ipaStart: '/ʌnˈjuːʒuəl/', meaningVi: 'một câu chuyện khác thường', explanationVi: 'Bắt đầu bằng nguyên âm /ʌ/ → dùng "an unusual story".' },
  { id: 'an-27', phrase: 'historic hotel', correctArticle: 'a', ipaStart: '/hɪˈstɒrɪk/', meaningVi: 'một khách sạn lịch sử', explanationVi: 'Trong tiếng Anh hiện đại, "h" ở "historic" được phát âm rõ /h/ → dùng "a historic hotel".' },
  { id: 'an-28', phrase: 'FAQ section', correctArticle: 'an', ipaStart: '/ˌef.eɪˈkjuː/', meaningVi: 'một mục Câu hỏi thường gặp', explanationVi: 'Chữ "F" đọc là /ef/ (bắt đầu bằng nguyên âm /e/) → dùng "an FAQ section".' },
];

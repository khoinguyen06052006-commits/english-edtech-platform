import { CardMutableFields } from '../apply-flashcard-fixes';

export interface CuratedOverride {
  patch: Partial<CardMutableFields>;
  reason: string;
}

/**
 * Hand-curated lexicographer overrides keyed by card_id (for deck-specific fixes)
 * or by "deckSlug::frontLower" for readability and resilience.
 */
export const CURATED_CARD_OVERRIDES_BY_ID: Record<string, CuratedOverride> = {
  // ── Corrupted Unicode / HTML / Mojibake / Dictionary Stubs ──
  '42b10e18-d492-4d01-aaa4-2aa01c0dacce': {
    reason: 'Sửa lỗi rác ký tự IPA tràn vào back_text của "ought"',
    patch: {
      back_text: 'nên, phải (bổn phận, lời khuyên)',
      part_of_speech: 'verb',
      ipa: '/ɔːt/',
      example_sentence: 'You ought to review your notes carefully before the exam.',
      example_translation: 'Bạn nên ôn lại ghi chép thật kỹ trước kỳ thi.',
      synonyms: ['should'],
      usage_note: 'Luôn đi với "to + động từ nguyên mẫu" (ought to do sth), mang sắc thái khuyên nhủ hoặc bổn phận.',
    },
  },
  'd86aa029-3dbe-4220-ae74-00569c440004': {
    reason: 'Xóa thẻ rác <khngu> và chuẩn hóa nghĩa tiếng Việt cho "alright"',
    patch: {
      back_text: 'ổn, ổn thỏa, chấp nhận được',
      part_of_speech: 'adjective',
      ipa: '/ɔːlˈraɪt/',
      example_sentence: 'Everything will be alright as long as we stay calm.',
      example_translation: 'Mọi chuyện rồi sẽ ổn miễn là chúng ta giữ bình tĩnh.',
      synonyms: ['okay', 'fine', 'acceptable'],
      usage_note: 'Trong văn viết trang trọng (như IELTS Writing), nên viết tách thành hai từ "all right".',
    },
  },
  '1399dc01-496b-4ef8-9cdb-3db5c91b6ac6': {
    reason: 'Sửa lỗi NBSP vỡ dấu "gi c quan" -> "giác quan" của "sense"',
    patch: {
      back_text: 'giác quan; cảm giác; ý nghĩa hợp lý',
      part_of_speech: 'noun',
      ipa: '/sens/',
      example_sentence: 'Dogs have an amazingly sharp sense of smell.',
      example_translation: 'Loài chó có khứu giác nhạy bén đáng kinh ngạc.',
      synonyms: ['feeling', 'perception', 'meaning'],
      usage_note: 'Cụm hay gặp: "make sense" (có lý, dễ hiểu), "a sense of humor" (khiếu hài hước).',
    },
  },
  '4f99b29d-7198-477f-bb26-26a6ce67a1cd': {
    reason: 'Sửa lỗi vỡ ký tự Unicode "giᮣt" -> "giết" của "kill"',
    patch: {
      back_text: 'giết, làm chết; tiêu diệt',
      part_of_speech: 'verb',
      ipa: '/kɪl/',
      example_sentence: 'Sudden frost can kill young plants overnight.',
      example_translation: 'Sương giá đột ngột có thể làm chết cây non chỉ sau một đêm.',
      synonyms: ['destroy', 'eliminate'],
      usage_note: 'Thành ngữ thông dụng: "kill time" (giết thời gian trong lúc chờ đợi).',
    },
  },
  'c4b39de6-e738-4f05-b732-22088db00816': {
    reason: 'Sửa lỗi vỡ ký tự Unicode "bᮣu" -> "uốn cong, bẻ cong" của "bend"',
    patch: {
      back_text: 'uốn cong, bẻ cong, cúi gập xuống',
      part_of_speech: 'verb',
      ipa: '/bend/',
      example_sentence: 'Bend your knees slightly when lifting a heavy box.',
      example_translation: 'Hãy hơi gập đầu gối khi nhấc một chiếc hộp nặng.',
      synonyms: ['curve', 'flex', 'fold'],
      usage_note: 'Động từ bất quy tắc: bend – bent – bent.',
    },
  },
  'fa9495c9-e31f-4d62-bc29-c06454f993fa': {
    reason: 'Sửa lỗi vỡ ký tự Devanagari "sह" -> "sự ra đời, sự sinh nở" của "birth"',
    patch: {
      back_text: 'sự ra đời, sự sinh nở; nguồn gốc',
      part_of_speech: 'noun',
      ipa: '/bɝːθ/',
      example_sentence: 'Please write your date of birth clearly on the form.',
      example_translation: 'Vui lòng ghi rõ ngày sinh của bạn vào biểu mẫu.',
      synonyms: ['delivery', 'origin'],
      usage_note: 'Cụm cố định: "date of birth" (ngày sinh), "give birth to" (sinh ra).',
    },
  },
  'e8359682-850a-4c8e-a58e-15bb811551b6': {
    reason: 'Sửa lỗi vỡ chữ "th’c" -> "thiếc; hộp thiếc" của "tin"',
    patch: {
      back_text: 'thiếc; hộp thiếc, đồ hộp',
      part_of_speech: 'noun',
      ipa: '/tɪn/',
      example_sentence: 'She opened a tin of tomatoes to make pasta sauce.',
      example_translation: 'Cô ấy mở một hộp cà chua đóng lon để nấu sốt mì Ý.',
      synonyms: ['can', 'container'],
      usage_note: 'Trong tiếng Anh–Anh dùng "tin" (a tin of beans), còn Anh–Mỹ thường dùng "can".',
    },
  },
  '624dc653-1359-4bda-a875-6e7091f4a390': {
    reason: 'Sửa lỗi cắt cụt "danh t" -> "danh từ" của "noun"',
    patch: {
      back_text: 'danh từ',
      part_of_speech: 'noun',
      ipa: '/naʊn/',
      example_sentence: 'A noun names a person, place, thing, or idea.',
      example_translation: 'Danh từ dùng để gọi tên người, địa điểm, sự vật hoặc ý niệm.',
      synonyms: [],
      usage_note: 'Chia thành danh từ đếm được (countable noun) và không đếm được (uncountable noun).',
    },
  },
  'e05084fe-52d5-4b15-b518-5288395381bf': {
    reason: 'Sửa lỗi dịch nhầm hoàn toàn "đóng hộp" của trợ động từ "could"',
    patch: {
      back_text: 'có thể, đã có thể (quá khứ của can; lời nhờ lịch sự)',
      part_of_speech: 'verb',
      ipa: '/kʊd/',
      example_sentence: 'Could you speak a little more slowly, please?',
      example_translation: 'Bạn có thể nói chậm hơn một chút được không?',
      synonyms: ['might', 'be able to'],
      usage_note: 'Dùng "Could you...?" để nhờ vả lịch sự hơn "Can you...?".',
    },
  },
  'f1baf6b7-d9c0-4021-b349-2403d040c111': {
    reason: 'Sửa lỗi "night)" và POS "verb" của "tonight"',
    patch: {
      back_text: 'tối nay, đêm nay',
      part_of_speech: 'adverb',
      ipa: '/təˈnaɪt/',
      example_sentence: 'Tonight it will rain, so remember to bring an umbrella.',
      example_translation: 'Tối nay trời sẽ mưa, vì vậy nhớ mang theo ô nhé.',
      synonyms: ['this evening'],
      usage_note: 'Không dùng giới từ "in/at/on" trước "tonight" (nói "see you tonight", không nói "at tonight").',
    },
  },
  '47b08c42-1390-44e7-82f4-9207fa273a8d': {
    reason: 'Sửa lỗi "my pretty..." của "pretty"',
    patch: {
      back_text: 'xinh đẹp, dễ thương; khá (khi là trạng từ)',
      part_of_speech: 'adjective',
      ipa: '/ˈprɪt̬.i/',
      example_sentence: 'She lives in a pretty little house near the park.',
      example_translation: 'Cô ấy sống trong một ngôi nhà nhỏ xinh gần công viên.',
      synonyms: ['attractive', 'lovely', 'charming'],
      usage_note: 'Khi đứng trước tính từ/trạng từ ("pretty good"), "pretty" mang nghĩa "khá".',
    },
  },
  'b5d2bd88-7d93-42c5-bc7f-857b23327b09': {
    reason: 'Thay tham chiếu cụt "xem sudden" bằng nghĩa tiếng Việt chuẩn cho "suddenly"',
    patch: {
      back_text: 'đột ngột, thình lình, bất ngờ',
      part_of_speech: 'adverb',
      ipa: '/ˈsʌd.ən.li/',
      example_sentence: 'Suddenly, dark clouds filled the sky and it started to pour.',
      example_translation: 'Đột nhiên, mây đen phủ kín bầu trời và mưa bắt đầu trút xuống.',
      synonyms: ['abruptly', 'unexpectedly', 'all of a sudden'],
      usage_note: 'Có thể đặt đầu câu (theo sau là dấu phẩy) để nhấn mạnh tình huống bất ngờ.',
    },
  },
  '5ed5d903-b6b4-4c96-8f43-e2236902422e': {
    reason: 'Thay tham chiếu cụt "xem increase", POS "verb" và bổ sung IPA/ví dụ cho "increasingly"',
    patch: {
      back_text: 'ngày càng, càng lúc càng tăng',
      part_of_speech: 'adverb',
      ipa: '/ɪnˈkriː.sɪŋ.li/',
      example_sentence: 'Remote work has become increasingly common in the tech industry.',
      example_translation: 'Làm việc từ xa ngày càng trở nên phổ biến trong ngành công nghệ.',
      synonyms: ['progressively', 'more and more'],
      usage_note: 'Thường đứng trước tính từ hoặc phân từ ("increasingly popular", "increasingly difficult").',
    },
  },
  'cf6ecf22-402d-42f9-a30e-3456092e9e6b': {
    reason: 'Dịch nghĩa tiếng Anh chưa dịch và sửa POS của "amazed"',
    patch: {
      back_text: 'kinh ngạc, vô cùng ngạc nhiên',
      part_of_speech: 'adjective',
      ipa: '/əˈmeɪzd/',
      example_sentence: 'He was amazed when he saw the final test results.',
      example_translation: 'Anh ấy đã vô cùng kinh ngạc khi nhìn thấy kết quả bài kiểm tra cuối cùng.',
      synonyms: ['astonished', 'stunned', 'astounded'],
      usage_note: 'Dùng "be amazed at/by sth" để diễn tả cảm xúc của người (khác "amazing" chỉ tính chất sự việc).',
    },
  },
  '88935334-c64a-4ed4-a104-267ec356b398': {
    reason: 'Dịch nghĩa tiếng Anh chưa dịch của "dressed"',
    patch: {
      back_text: 'đã mặc quần áo, ăn mặc chỉnh tề',
      part_of_speech: 'adjective',
      ipa: '/drest/',
      example_sentence: 'He was dressed neatly for the morning job interview.',
      example_translation: 'Anh ấy ăn mặc gọn gàng cho buổi phỏng vấn xin việc buổi sáng.',
      synonyms: ['clothed', 'attired'],
      usage_note: 'Cụm thông dụng: "get dressed" (mặc quần áo), "be dressed in + trang phục/màu sắc".',
    },
  },
  'b971c0fa-b3f2-4e8e-b5be-806181db082d': {
    reason: 'Dịch nghĩa tiếng Anh chưa dịch của "strongly"',
    patch: {
      back_text: 'mạnh mẽ, kịch liệt, kiên quyết',
      part_of_speech: 'adverb',
      ipa: '/ˈstrɔːŋ.li/',
      example_sentence: 'We strongly advise backing up important documents every week.',
      example_translation: 'Chúng tôi đặc biệt khuyên bạn nên sao lưu tài liệu quan trọng hàng tuần.',
      synonyms: ['firmly', 'heavily', 'intensely'],
      usage_note: 'Collocation chuẩn IELTS: "strongly agree/disagree/recommend/believe".',
    },
  },
  'bdf8e870-766c-40b6-af27-bc9950b29783': {
    reason: 'Dịch nghĩa tiếng Anh chưa dịch của "pro"',
    patch: {
      back_text: 'ưu điểm, mặt thuận lợi; người chuyên nghiệp',
      part_of_speech: 'noun',
      ipa: '/proʊ/',
      example_sentence: 'What are the pros and cons of buying an electric car?',
      example_translation: 'Những ưu và nhược điểm của việc mua xe điện là gì?',
      synonyms: ['advantage', 'benefit', 'professional'],
      usage_note: 'Thường đi theo cặp "pros and cons" (ưu và nhược điểm).',
    },
  },
  '1c6a8327-bee1-4577-820e-8be70781829b': {
    reason: 'Dịch nghĩa tiếng Anh chưa dịch của "harbor"',
    patch: {
      back_text: 'bến cảng; nơi trú ẩn an toàn',
      part_of_speech: 'noun',
      ipa: '/ˈhɑːr.bɚ/',
      example_sentence: 'The fishing boats returned to the harbor before the storm hit.',
      example_translation: 'Những con tàu đánh cá quay về bến cảng trước khi cơn bão ập đến.',
      synonyms: ['port', 'haven', 'shelter'],
      usage_note: 'Anh–Mỹ viết "harbor", Anh–Anh viết "harbour". Làm động từ nghĩa là "nuôi dưỡng (cảm xúc/nghi ngờ)".',
    },
  },
  '28d3d04d-9f36-4ed0-b9cb-ea1fdb7a7f1b': {
    reason: 'Dịch nghĩa tiếng Anh chưa dịch của "whilst"',
    patch: {
      back_text: 'trong khi, mặc dù (trang trọng, Anh–Anh)',
      part_of_speech: 'conjunction',
      ipa: '/waɪlst/',
      example_sentence: 'She took careful notes whilst listening to the keynote speech.',
      example_translation: 'Cô ấy ghi chép cẩn thận trong khi lắng nghe bài phát biểu chính.',
      synonyms: ['while', 'whereas'],
      usage_note: 'Đồng nghĩa với "while", phổ biến hơn trong văn viết trang trọng tiếng Anh–Anh.',
    },
  },

  // ── Untranslated UK/US Equivalents & BACK_EQUALS_FRONT ──
  'e1e34f09-bf4c-42c4-992a-b58c43279ddb': {
    reason: 'Sửa lỗi chính tả "thetre" chưa dịch của "theater"',
    patch: {
      back_text: 'nhà hát, rạp hát, rạp chiếu phim',
      part_of_speech: 'noun',
      ipa: '/ˈθiː.ə.t̬ɚ/',
      example_sentence: 'We booked two front-row tickets at the local theater.',
      example_translation: 'Chúng tôi đã đặt hai vé hàng đầu tại nhà hát địa phương.',
      synonyms: ['playhouse', 'cinema', 'auditorium'],
      usage_note: 'Anh–Mỹ viết "theater", Anh–Anh viết "theatre".',
    },
  },
  '9f4fa2d9-2ef8-4a8e-87e2-7ff8cbeea7bf': {
    reason: 'Dịch nghĩa tiếng Việt cho "offense" (hiện đang ghi "offence")',
    patch: {
      back_text: 'hành vi phạm tội, lỗi vi phạm; sự xúc phạm',
      part_of_speech: 'noun',
      ipa: '/əˈfens/',
      example_sentence: 'Speeding in a school zone is a serious traffic offense.',
      example_translation: 'Chạy quá tốc độ trong khu vực trường học là lỗi giao thông nghiêm trọng.',
      synonyms: ['violation', 'crime', 'insult'],
      usage_note: 'Cụm hay gặp: "take offense at sth" (cảm thấy bị xúc phạm); Anh–Anh viết "offence".',
    },
  },
  '4c32b974-004f-41e3-b250-663437f350b2': {
    reason: 'Dịch nghĩa tiếng Việt cho "defense" (hiện đang ghi "defence")',
    patch: {
      back_text: 'sự phòng thủ, sự bảo vệ; quốc phòng',
      part_of_speech: 'noun',
      ipa: '/dɪˈfens/',
      example_sentence: 'The team built a strong defense in the second half.',
      example_translation: 'Đội bóng đã xây dựng hàng phòng ngự vững chắc trong hiệp hai.',
      synonyms: ['protection', 'security', 'shield'],
      usage_note: 'Cụm thông dụng: "in defense of" (để bảo vệ cho); Anh–Anh viết "defence".',
    },
  },
  'ac5bdf61-70d1-4197-8cc3-944e3354cb24': {
    reason: 'Dịch nghĩa tiếng Việt cho "honor" (hiện đang ghi "honour")',
    patch: {
      back_text: 'danh dự, niềm vinh dự, lòng tôn kính',
      part_of_speech: 'noun',
      ipa: '/ˈɑː.nɚ/',
      example_sentence: 'It is a great honor to represent our school at the national finals.',
      example_translation: 'Thật là một niềm vinh dự lớn khi được đại diện cho trường tại vòng chung kết toàn quốc.',
      synonyms: ['privilege', 'respect', 'dignity'],
      usage_note: 'Chữ "h" đầu từ là âm câm nên dùng mạo từ "an": "an honor".',
    },
  },
  '34b768fd-4eec-4f05-9910-5314196d33be': {
    reason: 'Dịch nghĩa tiếng Việt cho "center" (hiện đang ghi "centre")',
    patch: {
      back_text: 'trung tâm, điểm chính giữa',
      part_of_speech: 'noun',
      ipa: '/ˈsen.t̬ɚ/',
      example_sentence: 'The new sports center is located right in the heart of the city.',
      example_translation: 'Trung tâm thể thao mới nằm ngay tại trung tâm thành phố.',
      synonyms: ['middle', 'hub', 'core'],
      usage_note: 'Anh–Mỹ viết "center", Anh–Anh viết "centre".',
    },
  },
  '43902b19-d9ce-47b5-a559-140008329d15': {
    reason: 'Dịch nghĩa tiếng Việt cho "color" (hiện đang ghi "colour")',
    patch: {
      back_text: 'màu sắc',
      part_of_speech: 'noun',
      ipa: '/ˈkʌl.ɚ/',
      example_sentence: 'What is your favorite color for a bedroom wall?',
      example_translation: 'Màu sắc yêu thích của bạn cho tường phòng ngủ là gì?',
      synonyms: ['hue', 'shade', 'tint'],
      usage_note: 'Anh–Mỹ viết "color", Anh–Anh viết "colour".',
    },
  },
  '19ec727b-07bd-41c9-836d-391bc3d4b26e': {
    reason: 'Dịch nghĩa tiếng Việt chuẩn cho "banner" (thay vì "bandrol")',
    patch: {
      back_text: 'biểu ngữ, băng rôn, khẩu hiệu',
      part_of_speech: 'noun',
      ipa: '/ˈbæn.ɚ/',
      example_sentence: 'Volunteers hung a bright welcome banner above the main entrance.',
      example_translation: 'Các tình nguyện viên đã treo một băng rôn chào mừng nổi bật phía trên cổng chính.',
      synonyms: ['placard', 'sign', 'streamer'],
      usage_note: 'Cũng dùng trong tiếp thị số: "banner ad" (quảng cáo biểu ngữ trên web).',
    },
  },
  '571a3b83-8e35-4df1-ad1a-ca76d0e9993c': {
    reason: 'Chuẩn hóa nghĩa tiếng Việt, POS (noun) và ví dụ cho "radio"',
    patch: {
      back_text: 'đài phát thanh, máy thu thanh (radio)',
      part_of_speech: 'noun',
      ipa: '/ˈreɪ.di.oʊ/',
      example_sentence: 'I like listening to English podcasts and the radio during my morning drive.',
      example_translation: 'Tôi thích nghe podcast tiếng Anh và đài phát thanh trên đường lái xe buổi sáng.',
      synonyms: ['broadcast', 'receiver'],
      usage_note: 'Thường đi với mạo từ "the": "listen to the radio", "hear it on the radio".',
    },
  },
  'efca57b3-ebe5-4fa9-b8b7-8597a5bcc79c': {
    reason: 'Bổ sung nghĩa tiếng Việt rõ ràng và ví dụ song ngữ cho "video"',
    patch: {
      back_text: 'đoạn phim, băng hình (video)',
      part_of_speech: 'noun',
      ipa: '/ˈvɪd.i.oʊ/',
      example_sentence: 'She recorded a short video to explain the grammar rule clearly.',
      example_translation: 'Cô ấy quay một đoạn video ngắn để giải thích quy tắc ngữ pháp thật rõ ràng.',
      synonyms: ['clip', 'recording', 'footage'],
      usage_note: 'Số nhiều là "videos" (chỉ thêm -s, không thêm -es).',
    },
  },
  '8c8ca405-5188-494b-a079-32a5245766da': {
    reason: 'Bổ sung nghĩa tiếng Việt và bản dịch ví dụ cho "email"',
    patch: {
      back_text: 'thư điện tử (email)',
      part_of_speech: 'noun',
      ipa: '/ˈiː.meɪl/',
      example_sentence: 'He sent me the meeting schedule via email this morning.',
      example_translation: 'Anh ấy đã gửi lịch họp cho tôi qua thư điện tử sáng nay.',
      synonyms: ['electronic mail', 'message'],
      usage_note: 'Vừa là danh từ (send an email), vừa là động từ (email someone).',
    },
  },
  'f1a1d1b5-2d30-4c11-8e00-00b343f2bcbb': {
    reason: 'Bổ sung nghĩa tiếng Việt và ví dụ song ngữ cho "euro"',
    patch: {
      back_text: 'đồng euro (đơn vị tiền tệ châu Âu)',
      part_of_speech: 'noun',
      ipa: '/ˈjʊr.oʊ/',
      example_sentence: 'This train ticket to Paris costs forty-five euros.',
      example_translation: 'Vé tàu đến Paris này có giá bốn mươi lăm euro.',
      synonyms: ['currency'],
      usage_note: 'Ký hiệu tiền tệ là € và đặt trước con số trong văn bản tiếng Anh (€45).',
    },
  },
  '1338962a-6043-4894-af09-1e80aec9bd96': {
    reason: 'Bổ sung nghĩa tiếng Việt và ví dụ song ngữ cho "internet"',
    patch: {
      back_text: 'mạng toàn cầu, mạng Internet',
      part_of_speech: 'noun',
      ipa: '/ˈɪn.t̬ɚ.net/',
      example_sentence: 'We need a stable internet connection for our online class.',
      example_translation: 'Chúng tôi cần đường truyền mạng ổn định cho lớp học trực tuyến.',
      synonyms: ['web', 'cyberspace', 'network'],
      usage_note: 'Thường đi với "the" và giới từ "on": "search on the internet".',
    },
  },
  'ba82fc4a-dd98-4097-93be-24b0320eeae9': {
    reason: 'Bổ sung nghĩa tiếng Việt và ví dụ chuẩn cho "robot"',
    patch: {
      back_text: 'người máy, rô-bốt tự động',
      part_of_speech: 'noun',
      ipa: '/ˈroʊ.bɑːt/',
      example_sentence: 'Modern factories use robots to assemble precision electronics.',
      example_translation: 'Các nhà máy hiện đại sử dụng người máy để lắp ráp linh kiện điện tử chính xác.',
      synonyms: ['automaton', 'android', 'machine'],
      usage_note: 'Tính từ tương ứng là "robotic" (thuộc người máy / máy móc).',
    },
  },
  '35e2d8e7-5f4b-4b3c-a35a-1ac579cc6ff7': {
    reason: 'Bổ sung nghĩa tiếng Việt rõ ràng và ví dụ chuẩn cho "inch"',
    patch: {
      back_text: 'đơn vị đo độ dài inch (bằng 2,54 cm)',
      part_of_speech: 'noun',
      ipa: '/ɪntʃ/',
      example_sentence: 'The new laptop screen measures fourteen inches diagonally.',
      example_translation: 'Màn hình máy tính xách tay mới có đường chéo dài mười bốn inch.',
      synonyms: [],
      usage_note: '1 foot = 12 inches; số nhiều là "inches".',
    },
  },
  'c1b0c7c4-25d8-42b5-ab00-b2c4d95f28fd': {
    reason: 'Bổ sung nghĩa tiếng Việt và ví dụ song ngữ cho "catalogue"',
    patch: {
      back_text: 'danh mục sản phẩm, mục lục tra cứu',
      part_of_speech: 'noun',
      ipa: '/ˈkæt̬.əl.ɑːɡ/',
      example_sentence: 'You can browse our latest furniture designs in the online catalogue.',
      example_translation: 'Bạn có thể xem các mẫu nội thất mới nhất trong danh mục trực tuyến của chúng tôi.',
      synonyms: ['directory', 'inventory', 'listing'],
      usage_note: 'Anh–Anh viết "catalogue", Anh–Mỹ thường viết gọn là "catalog".',
    },
  },

  // ── Polysemy / Context Mismatches / Broken Examples ──
  '1e643212-237d-46fd-ae66-6014929b2136': {
    reason: 'Thay câu ví dụ sai ngữ cảnh "happy dispatch" (tự sát) bằng câu logistics chuẩn cho "dispatch"',
    patch: {
      back_text: 'xuất kho, gửi hàng đi (cho đơn vị vận chuyển)',
      part_of_speech: 'verb',
      ipa: '/dɪˈspætʃ/',
      example_sentence: 'All online orders placed before 3 p.m. are dispatched the same day.',
      example_translation: 'Mọi đơn hàng trực tuyến đặt trước 3 giờ chiều đều được xuất kho giao trong ngày.',
      synonyms: ['ship', 'send out', 'expedite'],
      usage_note: 'Rất phổ biến trong thông báo thương mại điện tử: "Your order has been dispatched".',
    },
  },
  '09c74adf-b8e4-418d-88c3-6b6d45a020ef': {
    reason: 'Thay ví dụ lệch nghĩa "pitch from a rock" bằng ví dụ marketing/sales chuẩn cho "pitch"',
    patch: {
      back_text: 'bài thuyết trình chào hàng, màn gọi vốn (kinh doanh)',
      part_of_speech: 'noun',
      ipa: '/pɪtʃ/',
      example_sentence: 'Her five-minute sales pitch convinced three investors to back the startup.',
      example_translation: 'Bài thuyết trình chào hàng dài năm phút của cô ấy đã thuyết phục ba nhà đầu tư rót vốn cho dự án.',
      synonyms: ['presentation', 'proposal', 'sales talk'],
      usage_note: 'Cụm quen thuộc: "elevator pitch" (bài giới thiệu ngắn gọn trong 30–60 giây).',
    },
  },
  '63447322-1b55-4d57-a287-bdb6e3cdfd26': {
    reason: 'Thay ví dụ lệch nghĩa "headlong pitch from a rock" bằng ví dụ thể thao chuẩn cho "pitch"',
    patch: {
      back_text: 'sân cỏ thi đấu thể thao (bóng đá, cricket); cao độ âm thanh',
      part_of_speech: 'noun',
      ipa: '/pɪtʃ/',
      example_sentence: 'The players walked onto the wet football pitch as the rain stopped.',
      example_translation: 'Các cầu thủ bước ra sân bóng ướt sũng ngay khi cơn mưa tạnh.',
      synonyms: ['field', 'ground', 'turf'],
      usage_note: 'Tiếng Anh–Anh dùng "football pitch", còn Anh–Mỹ dùng "soccer field".',
    },
  },
  'da47b40a-e069-4ad1-afd8-9fe060106bd3': {
    reason: 'Thay ví dụ "old book" (danh từ sách cũ) bằng ví dụ đặt phòng khách sạn đúng nghĩa động từ "book"',
    patch: {
      back_text: 'đặt trước (phòng khách sạn, vé máy bay, bàn ăn)',
      part_of_speech: 'verb',
      ipa: '/bʊk/',
      example_sentence: 'We should book our hotel room early because rooms fill up fast in summer.',
      example_translation: 'Chúng ta nên đặt phòng khách sạn sớm vì mùa hè phòng hết rất nhanh.',
      synonyms: ['reserve', 'schedule'],
      usage_note: 'Trong du lịch: "fully booked" nghĩa là đã kín chỗ/hết phòng.',
    },
  },
  '9269383c-af0d-4516-b288-eff8c8b8e271': {
    reason: 'Sửa POS "adjective" -> "noun" và thay câu template spam cho "cookie" (deck an ninh mạng)',
    patch: {
      back_text: 'tệp cookie trình duyệt (ghi nhớ phiên đăng nhập web)',
      part_of_speech: 'noun',
      ipa: '/ˈkʊk.i/',
      example_sentence: 'This website uses cookies to keep you signed in and remember your language settings.',
      example_translation: 'Trang web này sử dụng tệp cookie để duy trì đăng nhập và ghi nhớ cài đặt ngôn ngữ của bạn.',
      synonyms: ['browser token', 'session file'],
      usage_note: 'Trong công nghệ web, "clear cookies" nghĩa là xóa dữ liệu phiên đăng nhập trình duyệt.',
    },
  },
  'e76e0a86-274a-42ca-aa5b-942901db87eb': {
    reason: 'Thay câu lệch nghĩa "quick on one\'s pin" bằng ví dụ ngân hàng/ATM chuẩn cho "PIN"',
    patch: {
      back_text: 'mã số bảo mật PIN (thẻ ngân hàng, ATM)',
      part_of_speech: 'noun',
      ipa: '/pɪn/',
      example_sentence: 'Never share your four-digit PIN with anyone when using an ATM.',
      example_translation: 'Đừng bao giờ chia sẻ mã PIN bốn chữ số của bạn với bất kỳ ai khi dùng máy ATM.',
      synonyms: ['passcode', 'security code'],
      usage_note: 'Viết tắt của "Personal Identification Number" (mã số định danh cá nhân).',
    },
  },
  '5be623f7-d4d4-4568-99ab-eb274ff13b00': {
    reason: 'Sửa POS "adjective" -> "noun" và dấu ngoặc thừa trong ví dụ của "eel"',
    patch: {
      back_text: 'con lươn, lươn biển thân dài',
      part_of_speech: 'noun',
      ipa: '/iːl/',
      example_sentence: 'The diver spotted a bright green moray eel hiding inside the coral reef.',
      example_translation: 'Người thợ lặn phát hiện một con lươn biển màu xanh tươi ẩn mình trong rạn san hô.',
      synonyms: [],
      usage_note: 'Thành ngữ phổ biến: "as slippery as an eel" (trơn tuột như lươn, rất khó nắm bắt).',
    },
  },
  '1cfbeb4a-15fb-44d4-bc22-c3ba6591a712': {
    reason: 'Thay câu ví dụ cổ tiếng Pháp "Point de Venise" bằng ví dụ A1 thực tế cho "point"',
    patch: {
      back_text: 'điểm, ý chính, vấn đề cốt lõi',
      part_of_speech: 'noun',
      ipa: '/pɔɪnt/',
      example_sentence: 'You made a very good point during our team discussion.',
      example_translation: 'Bạn đã nêu ra một ý kiến rất xác đáng trong buổi thảo luận nhóm.',
      synonyms: ['idea', 'detail', 'aspect'],
      usage_note: 'Cụm hay dùng: "get to the point" (đi thẳng vào vấn đề), "make a point" (nêu quan điểm).',
    },
  },
  'c68a68c4-62eb-4e80-a1d2-c72daa8a526c': {
    reason: 'Dịch bản dịch ví dụ đang bị giữ nguyên tiếng Anh cho "love"',
    patch: {
      back_text: 'tình yêu, lòng yêu thương',
      part_of_speech: 'noun',
      ipa: '/lʌv/',
      example_sentence: 'A parent’s love for their children is unconditional.',
      example_translation: 'Tình yêu thương của cha mẹ dành cho con cái là vô điều kiện.',
      synonyms: ['affection', 'devotion', 'fondness'],
      usage_note: 'Cũng là động từ thông dụng: "love doing sth / love to do sth" (rất thích làm gì).',
    },
  },
  '340257e7-25eb-4a54-b26f-bbf9dfd6bcb3': {
    reason: 'Sửa lỗi rác ký tự "[di\'dʌkʃn]" trong example_translation của "deduct"',
    patch: {
      back_text: 'khấu trừ, trừ bớt (từ tổng số tiền, thu nhập)',
      part_of_speech: 'verb',
      ipa: '/dɪˈdʌkt/',
      example_sentence: 'The company will deduct ten percent from your salary for health insurance.',
      example_translation: 'Công ty sẽ khấu trừ mười phần trăm tiền lương của bạn cho bảo hiểm y tế.',
      synonyms: ['subtract', 'withhold', 'take off'],
      usage_note: 'Thường đi với giới từ "from": deduct [amount] from [total]. Danh từ là "deduction".',
    },
  },
  'f9966b27-92d7-4a47-811f-bc36411bb825': {
    reason: 'Xóa dấu ngoặc vuông thừa "]" trong ví dụ của "limit"',
    patch: {
      example_sentence: 'There is a strict speed limit of fifty kilometers per hour on this street.',
      example_translation: 'Tuyến đường này có giới hạn tốc độ nghiêm ngặt năm mươi ki-lô-mét mỗi giờ.',
    },
  },
  'ada348a1-5dc1-4596-b1c2-724906acc48b': {
    reason: 'Sửa nghĩa A2 quá hẹp "barơ (đơn vị áp suất)" thành nghĩa cốt lõi của "bar"',
    patch: {
      back_text: 'thanh, thỏi (sô-cô-la, xà phòng); quầy bar',
      part_of_speech: 'noun',
      ipa: '/bɑːr/',
      example_sentence: 'She shared a bar of dark chocolate with her classmates.',
      example_translation: 'Cô ấy chia sẻ một thanh sô-cô-la đen với các bạn cùng lớp.',
      synonyms: ['block', 'slab', 'pub'],
      usage_note: 'Cụm thông dụng: "a bar of soap/chocolate" (một bánh xà phòng / thanh sô-cô-la).',
    },
  },
  '81bf0aa1-6790-4569-97c3-19aa0767640f': {
    reason: 'Chuẩn hóa nghĩa A1 cốt lõi và POS (noun) cho "home"',
    patch: {
      back_text: 'nhà, mái ấm, gia đình; quê hương',
      part_of_speech: 'noun',
      ipa: '/hoʊm/',
      example_sentence: 'After a long trip, it feels wonderful to come back home.',
      example_translation: 'Sau một chuyến đi dài, cảm giác trở về nhà thật tuyệt vời.',
      synonyms: ['residence', 'household', 'dwelling'],
      usage_note: 'Khi đi với "go/come/get/arrive", không dùng giới từ "to": nói "go home" (không nói "go to home").',
    },
  },
  'a015cf4c-f5d9-4b70-8eb8-9ffae1e4258a': {
    reason: 'Thay nghĩa cổ "sự mang, sự khoác" bằng nghĩa B2 chuẩn "giả định" cho "assumption"',
    patch: {
      back_text: 'giả định, sự cho rằng (khi chưa có bằng chứng)',
      part_of_speech: 'noun',
      ipa: '/əˈsʌmp.ʃən/',
      example_sentence: 'Never make an assumption before checking all the facts.',
      example_translation: 'Đừng bao giờ vội đưa ra giả định trước khi kiểm chứng đủ sự thật.',
      synonyms: ['presumption', 'supposition', 'hypothesis'],
      usage_note: 'Collocation chuẩn: "make an assumption" (đưa ra giả định), "on the assumption that..." (với giả định rằng).',
    },
  },
  '6b339b2c-df48-4b85-ac36-f3c9b134b0d6': {
    reason: 'Làm sạch dấu "; )" và bổ sung nghĩa cốt lõi cho "core"',
    patch: {
      back_text: 'phần cốt lõi, trọng tâm; lõi (quả)',
      part_of_speech: 'noun',
      ipa: '/kɔːr/',
      example_sentence: 'Vocabulary and grammar form the core of language learning.',
      example_translation: 'Từ vựng và ngữ pháp tạo nên phần cốt lõi của việc học ngôn ngữ.',
      synonyms: ['heart', 'center', 'essence'],
      usage_note: 'Cụm hay gặp: "core values" (giá trị cốt lõi), "at the core of" (ở trọng tâm của).',
    },
  },
  '3f179e72-e535-4e45-8b1f-84691d107ec7': {
    reason: 'Sửa POS "noun" -> "adjective" và làm sạch dấu "; )" cho "due"',
    patch: {
      back_text: 'đến hạn, phải nộp, dự kiến (đến giờ)',
      part_of_speech: 'adjective',
      ipa: '/duː/',
      example_sentence: 'The final project report is due next Friday afternoon.',
      example_translation: 'Báo cáo dự án cuối kỳ có hạn nộp vào chiều thứ Sáu tuần tới.',
      synonyms: ['scheduled', 'expected', 'payable'],
      usage_note: 'Cụm phổ biến: "due to + danh từ" (do, bởi vì); "be due for" (đến lúc cần được).',
    },
  },
  'f9fefaa5-27dc-471f-8c64-dbebd580ec60': {
    reason: 'Sửa POS "verb" -> "adjective" và làm sạch "((cũng) typic)" cho "typical"',
    patch: {
      back_text: 'tiêu biểu, điển hình, đặc trưng',
      part_of_speech: 'adjective',
      ipa: '/ˈtɪp.ɪ.kəl/',
      example_sentence: 'A typical weekday for me starts with coffee and twenty flashcards.',
      example_translation: 'Một ngày làm việc điển hình của tôi bắt đầu bằng cà phê và hai mươi thẻ từ vựng.',
      synonyms: ['characteristic', 'representative', 'standard'],
      usage_note: 'Đi với giới từ "of": "be typical of sb/sth" (đặc trưng của ai/cái gì).',
    },
  },
  '7051fb69-674c-4d85-a252-53d845a1c75b': {
    reason: 'Sửa POS "adverb" -> "adjective" và làm sạch dấu "; )" cho "external"',
    patch: {
      back_text: 'bên ngoài, đối ngoại, từ ngoại cảnh',
      part_of_speech: 'adjective',
      ipa: '/ɪkˈstɝː.nəl/',
      example_sentence: 'External factors like weather can affect flight schedules.',
      example_translation: 'Các yếu tố bên ngoài như thời tiết có thể ảnh hưởng đến lịch bay.',
      synonyms: ['outer', 'outside', 'exterior'],
      usage_note: 'Trái nghĩa là "internal" (bên trong, nội bộ).',
    },
  },
  '588ac49e-2c65-4eb7-afdf-e48f21cdd455': {
    reason: 'Sửa POS "adjective" -> "adverb" và chuẩn hóa nghĩa trạng từ cho "heavily"',
    patch: {
      back_text: 'nặng nề, dữ dội, rất nhiều',
      part_of_speech: 'adverb',
      ipa: '/ˈhev.əl.i/',
      example_sentence: 'It rained heavily throughout the night, flooding several streets.',
      example_translation: 'Trời mưa tầm tã suốt đêm khiến nhiều con phố bị ngập.',
      synonyms: ['intensely', 'strongly', 'greatly'],
      usage_note: 'Collocation hay gặp: "rain/snow heavily" (mưa/tuyết dày), "rely heavily on" (phụ thuộc nhiều vào).',
    },
  },
  'f6d9ebd4-b8c6-44d1-ad51-0eff97d46cd3': {
    reason: 'Đóng ngoặc bị cắt cụt trong back_text của "reliable"',
    patch: {
      back_text: 'đáng tin cậy, chắc chắn, ổn định',
      part_of_speech: 'adjective',
      ipa: '/rɪˈlaɪ.ə.bəl/',
      example_sentence: 'She is a reliable colleague who always delivers work on time.',
      example_translation: 'Cô ấy là một đồng nghiệp đáng tin cậy, luôn hoàn thành công việc đúng hạn.',
      synonyms: ['dependable', 'trustworthy', 'consistent'],
      usage_note: 'Trái nghĩa là "unreliable" (không đáng tin cậy); danh từ là "reliability".',
    },
  },
  '0de36220-ba3f-44b7-a092-4e02bd6d84c7': {
    reason: 'Sửa tiền tố "Senior" và dấu ngoặc chưa đóng của "senior"',
    patch: {
      back_text: 'cấp cao, lâu năm; lớn tuổi hơn',
      part_of_speech: 'adjective',
      ipa: '/ˈsiː.njɚ/',
      example_sentence: 'The senior members of the team mentored all new hires.',
      example_translation: 'Các thành viên lâu năm trong nhóm đã hướng dẫn tất cả nhân sự mới.',
      synonyms: ['elder', 'high-ranking', 'experienced'],
      usage_note: 'So sánh dùng giới từ "to" (không dùng "than"): "senior to someone".',
    },
  },
  'd08aafc5-c36c-4ce8-9515-f0b10018d7e9': {
    reason: 'Sửa POS "adjective" -> "conjunction" và làm sạch "((cũng) just as)" của "as"',
    patch: {
      back_text: 'khi, trong khi; vì, bởi vì; như là',
      part_of_speech: 'conjunction',
      ipa: '/æz/',
      example_sentence: 'She smiled brightly as she opened the acceptance letter.',
      example_translation: 'Cô ấy mỉm cười rạng rỡ khi mở lá thư trúng tuyển.',
      synonyms: ['while', 'since', 'like'],
      usage_note: 'Có thể làm liên từ (khi/bởi vì) hoặc giới từ (với tư cách là: "work as a teacher").',
    },
  },
  'ade1722d-e824-42df-9677-b7b5e69d80d5': {
    reason: 'Sửa POS "verb" -> "adverb" cho "so"',
    patch: {
      back_text: 'rất, quá, đến nỗi; vì vậy (liên từ)',
      part_of_speech: 'adverb',
      ipa: '/soʊ/',
      example_sentence: 'It was so hot outside that everyone stayed indoors.',
      example_translation: 'Ngoài trời nóng đến mức mọi người đều ở trong nhà.',
      synonyms: ['very', 'extremely', 'therefore'],
      usage_note: 'Cấu trúc phổ biến: "so + adj/adv + that..." (quá... đến nỗi mà...).',
    },
  },
  '64632701-dcf4-435c-94cb-0f684fed299b': {
    reason: 'Sửa POS "noun" -> "pronoun" và bỏ "((cũng) someone)" của "somebody"',
    patch: {
      back_text: 'ai đó, một người nào đó',
      part_of_speech: 'pronoun',
      ipa: '/ˈsʌm.bɑː.di/',
      example_sentence: 'Somebody left their umbrella near the reception desk.',
      example_translation: 'Ai đó đã để quên chiếc ô gần quầy lễ tân.',
      synonyms: ['someone'],
      usage_note: 'Đồng nghĩa với "someone"; luôn chia động từ số ít ("Somebody is knocking").',
    },
  },
  'e35ccb74-88ff-48e9-a77b-396da5145d8b': {
    reason: 'Sửa POS "noun" -> "pronoun" và bỏ "((cũng) somebody)" của "someone"',
    patch: {
      back_text: 'ai đó, một người nào đó',
      part_of_speech: 'pronoun',
      ipa: '/ˈsʌm.wʌn/',
      example_sentence: 'Someone called for you while you were in the meeting.',
      example_translation: 'Có ai đó đã gọi tìm bạn khi bạn đang họp.',
      synonyms: ['somebody'],
      usage_note: 'Thường dùng trong câu khẳng định; sang câu phủ định/nghi vấn đổi thành "anyone".',
    },
  },
  'be99d25a-5477-44e1-8152-6592c7843060': {
    reason: 'Chuẩn hóa nghĩa sắc nét cho False Friend "sensitive" (thay "có cảm giác")',
    patch: {
      back_text: 'nhạy cảm, dễ bị tổn thương, dễ bị ảnh hưởng',
      part_of_speech: 'adjective',
      ipa: '/ˈsen.sə.t̬ɪv/',
      example_sentence: 'Her skin is very sensitive to strong sunlight.',
      example_translation: 'Làn da của cô ấy rất nhạy cảm với ánh nắng gay gắt.',
      synonyms: ['delicate', 'responsive', 'touchy'],
      usage_note: 'Tránh nhầm với "sensible" (hợp lý, biết điều). Đi với giới từ "to" (sensitive to sth).',
    },
  },
  '7d69d7dd-f19e-4579-b5ba-4fb51769740f': {
    reason: 'Chuẩn hóa nghĩa tính từ cho "royal" (thay "vua")',
    patch: {
      back_text: 'thuộc hoàng gia, hoàng tộc, vương giả',
      part_of_speech: 'adjective',
      ipa: '/ˈrɔɪ.əl/',
      example_sentence: 'Thousands of tourists visit the royal palace every weekend.',
      example_translation: 'Hàng nghìn du khách ghé thăm cung điện hoàng gia vào mỗi cuối tuần.',
      synonyms: ['regal', 'imperial', 'monarchic'],
      usage_note: 'Cụm quen thuộc: "royal family" (hoàng gia), "royal palace" (hoàng cung).',
    },
  },

  // ── False Friends & High-Visibility POS Corrections ──
  '6e65cffd-2266-4f1b-8f8c-eaeeb58cc171': {
    reason: 'Sửa POS "noun" -> "verb" cho "affect" trong deck mm-confusing-words',
    patch: {
      part_of_speech: 'verb',
      back_text: 'tác động, ảnh hưởng đến',
      usage_note: '"Affect" là động từ (ảnh hưởng đến), khác "effect" thường là danh từ (tác động, kết quả).',
    },
  },
  '3b537f98-6f65-4914-b414-8508454de9f7': {
    reason: 'Sửa POS "noun" -> "verb" cho "affect"',
    patch: {
      part_of_speech: 'verb',
      back_text: 'ảnh hưởng đến, tác động đến',
      usage_note: 'Là ngoại động từ nên đi thẳng với tân ngữ (không thêm "on"): "affect our health".',
    },
  },
  'e15da873-b699-4449-843e-5ae56330cbae': {
    reason: 'Sửa POS "adjective" -> "noun" cho "compliment"',
    patch: { part_of_speech: 'noun' },
  },
  '20fad874-ee58-48e7-a692-93e7c79401e7': {
    reason: 'Sửa POS "adjective" -> "noun" cho "compliment"',
    patch: { part_of_speech: 'noun' },
  },
  'a6130a8a-28e6-4ce8-8b16-69b471a02489': {
    reason: 'Sửa POS "verb" -> "adjective" cho "economic"',
    patch: { part_of_speech: 'adjective' },
  },
  'bf16d37a-2c38-443c-805c-8a18c5c38198': {
    reason: 'Sửa POS "verb" -> "adjective" cho "economical"',
    patch: { part_of_speech: 'adjective' },
  },
  '0a9d0f85-eb3f-4761-a744-527454845686': {
    reason: 'Sửa POS "verb" -> "adjective" cho "historic"',
    patch: { part_of_speech: 'adjective' },
  },
  '0eb98b18-e840-40f4-8433-c36e11cf4105': {
    reason: 'Sửa POS "verb" -> "adjective" cho "historical"',
    patch: { part_of_speech: 'adjective' },
  },
  '30ab4b0b-1260-4f2a-94b4-78c6353d6072': {
    reason: 'Sửa POS "adjective" -> "noun" cho "fabric"',
    patch: { part_of_speech: 'noun' },
  },
  '6b334f27-b251-4df0-9cb6-ba437e7b9093': {
    reason: 'Sửa POS "adjective" -> "noun" cho "stationery"',
    patch: { part_of_speech: 'noun' },
  },
  '9deadab8-b63d-4c58-8549-251a4f0731e2': {
    reason: 'Sửa POS "adjective" -> "verb" cho "attend"',
    patch: { part_of_speech: 'verb' },
  },
  '46e7a6ff-1ef0-47b6-b666-2cb6587719b7': {
    reason: 'Sửa POS "adverb" -> "verb" cho "imply"',
    patch: { part_of_speech: 'verb' },
  },
  '107a47bb-42f9-4724-b232-8a5832cffeaa': {
    reason: 'Sửa POS "adjective" -> "verb" cho "imply"',
    patch: { part_of_speech: 'verb' },
  },
  'fc05594c-1b74-4bce-95e4-b2333d3c7882': {
    reason: 'Sửa POS "adjective" -> "noun" cho "novel" (tiểu thuyết)',
    patch: { part_of_speech: 'noun' },
  },
  '4f292af4-2b14-44e3-9e29-c04b6cd8e5f5': {
    reason: 'Sửa POS "adjective" -> "noun" cho "novel" (tiểu thuyết)',
    patch: { part_of_speech: 'noun' },
  },
  '9b6ad55e-c720-41f8-9201-918d2b56874d': {
    reason: 'Sửa POS "adjective" -> "noun" cho "resume" (sơ yếu lý lịch)',
    patch: { part_of_speech: 'noun' },
  },
  'b31cae7a-b04a-468c-8307-2e22b0835a23': {
    reason: 'Sửa POS "adjective" -> "noun" cho "principal" (hiệu trưởng)',
    patch: { part_of_speech: 'noun' },
  },
  'ef90f851-c529-4359-bc1f-3732ea4a7887': {
    reason: 'Sửa POS "adjective" -> "noun" cho "kayak"',
    patch: { part_of_speech: 'noun' },
  },
  '655c96cd-77ef-4f52-84bc-065e8c7a6420': {
    reason: 'Sửa POS "adjective" -> "noun" cho "kale"',
    patch: { part_of_speech: 'noun' },
  },
  '8d3441ad-9fc6-456b-8e51-a4b571caef9b': {
    reason: 'Thay câu ví dụ sai "to ground." của "inch" trong deck mm-numbers-measurements',
    patch: {
      example_sentence: 'The picture frame is twelve inches wide and sixteen inches tall.',
      example_translation: 'Khung ảnh rộng mười hai inch và cao mười sáu inch.',
    },
  },
  '6aa2c29b-7f0d-4e5f-962a-68550d9dd984': {
    reason: 'Nâng cấp câu ví dụ đầy đủ cho "potato"',
    patch: {
      example_sentence: 'She roasted a tray of sweet potatoes with rosemary for dinner.',
      example_translation: 'Cô ấy nướng một khay khoai lang với lá hương thảo cho bữa tối.',
    },
  },
  '578f0320-c779-4dcd-b0d2-384673fcc11c': {
    reason: 'Nâng cấp câu ví dụ đầy đủ cho "calorie"',
    patch: {
      example_sentence: 'A brisk thirty-minute walk burns around one hundred and fifty calories.',
      example_translation: 'Đi bộ nhanh ba mươi phút giúp đốt cháy khoảng một trăm năm mươi calo.',
    },
  },
  'a6af3593-98b4-4ff3-9ac9-89078eb76e3a': {
    reason: 'Thay câu ví dụ lệch nghĩa "sponge on someone for tobacco" trong deck phòng tắm bằng ví dụ bọt biển chuẩn',
    patch: {
      part_of_speech: 'noun',
      example_sentence: 'Use a soft bath sponge with warm water to gently clean your skin.',
      example_translation: 'Dùng miếng bọt biển mềm cùng nước ấm để làm sạch da nhẹ nhàng.',
    },
  },
  '82624aab-c559-4d0e-aedc-783e9285f8c7': {
    reason: 'Thay câu ví dụ y học "nervous tissue" trong deck phòng tắm bằng ví dụ khăn giấy chuẩn',
    patch: {
      part_of_speech: 'noun',
      example_sentence: 'She kept a small box of soft facial tissues on the bathroom shelf.',
      example_translation: 'Cô ấy đặt một hộp khăn giấy mềm nhỏ trên kệ phòng tắm.',
    },
  },
  'a35c4177-2653-43ae-94e5-9cbbd55ab0c5': {
    reason: 'Sửa POS "verb" -> "adverb" và câu ví dụ bắt đầu bằng "..." cho "approximately"',
    patch: {
      part_of_speech: 'adverb',
      ipa: '/əˈprɑːk.sə.mət.li/',
      example_sentence: 'The train ride to the airport takes approximately forty minutes.',
      example_translation: 'Chuyến tàu ra sân bay mất xấp xỉ bốn mươi phút.',
    },
  },
  'b35d0550-4ba0-4605-8c09-8f77fc9da493': {
    reason: 'Thay câu ví dụ có dấu ngoặc vuông "[as] plain..." bằng câu chuẩn cho "plain"',
    patch: {
      part_of_speech: 'adjective',
      example_sentence: 'The instructions were written in plain English so everyone could follow.',
      example_translation: 'Bản hướng dẫn được viết bằng tiếng Anh rõ ràng, dễ hiểu để ai cũng theo kịp.',
    },
  },
  'a2b7dde7-4155-4f96-a954-806eeb361d8a': {
    reason: 'Thay ví dụ cụm lệch tỷ lệ dịch "To identify oneself with" bằng câu chuẩn cho "identify"',
    patch: {
      part_of_speech: 'verb',
      example_sentence: 'This diagnostic test helps you identify your weakest grammar topics.',
      example_translation: 'Bài kiểm tra chẩn đoán này giúp bạn nhận diện những chủ điểm ngữ pháp yếu nhất của mình.',
    },
  },
  'db8a7526-3268-4713-a5d0-1f05f6c7dec7': {
    reason: 'Chuẩn hóa IPA và ví dụ tự nhiên cho collocation "catch someone’s eye"',
    patch: {
      ipa: '/kætʃ ˈsʌm.wʌnz aɪ/',
      example_sentence: 'A bright emerald jacket in the shop window immediately caught my eye.',
      example_translation: 'Một chiếc áo khoác xanh lục bảo nổi bật trong tủ kính lập tức thu hút ánh nhìn của tôi.',
    },
  },
  '81b034b6-9773-4165-adf1-2059f5182aeb': {
    reason: 'Sửa IPA giả "/project/" bằng phiên âm Anh–Mỹ chuẩn',
    patch: { ipa: '/ˈprɑː.dʒekt/' },
  },
  '9811abe9-745f-46a4-b055-361a965a2e4d': {
    reason: 'Sửa IPA giả "/fluctuate/" và câu ví dụ toán học tự nhiên',
    patch: {
      ipa: '/ˈflʌk.tʃu.eɪt/',
      example_sentence: 'Daily temperatures in the desert fluctuate sharply between noon and midnight.',
      example_translation: 'Nhiệt độ hàng ngày ở sa mạc dao động mạnh giữa buổi trưa và nửa đêm.',
    },
  },
  'aec2ee52-0423-4dfd-8ed5-f6de3ba47a50': {
    reason: 'Sửa IPA giả "/protagonist/" và câu ví dụ văn học tự nhiên',
    patch: {
      ipa: '/proʊˈtæɡ.ə.nɪst/',
      example_sentence: 'The novel follows a brave young protagonist searching for her lost brother.',
      example_translation: 'Cuốn tiểu thuyết theo chân một nhân vật chính trẻ dũng cảm trên hành trình tìm em trai thất lạc.',
    },
  },
  '78fdf440-6126-4bab-8bbe-9ac21f08c5c3': {
    reason: 'Sửa IPA giả "/splint/" và câu ví dụ sơ cứu y tế chuẩn',
    patch: {
      ipa: '/splɪnt/',
      example_sentence: 'The paramedic applied a padded splint to keep the injured arm still.',
      example_translation: 'Nhân viên y tế đã đặt nẹp có đệm để cố định cánh tay bị thương.',
    },
  },
  'fceaf9a0-0a43-43df-b1e2-56c44a81172f': {
    reason: 'Sửa IPA giả "/fit in/" bằng phiên âm chuẩn',
    patch: { ipa: '/fɪt ɪn/' },
  },
  'ebfadc61-a01a-46bd-b761-7764bc4d349f': {
    reason: 'Sửa POS "adjective" -> "noun" và ví dụ tự nhiên cho "jazz"',
    patch: {
      part_of_speech: 'noun',
      ipa: '/dʒæz/',
      example_sentence: 'She likes listening to soft jazz while reading in the evening.',
      example_translation: 'Cô ấy thích nghe nhạc jazz nhẹ nhàng trong lúc đọc sách buổi tối.',
    },
  },
  '5cd2e133-dd5a-4247-9c9c-9b4fee587cd1': {
    reason: 'Chuẩn hóa IPA Anh–Mỹ gọn sạch cho "football"',
    patch: {
      ipa: '/ˈfʊt.bɔːl/',
      example_sentence: 'Our friends meet at the local field every Sunday to play football.',
      example_translation: 'Bạn bè chúng tôi gặp nhau ở sân địa phương mỗi Chủ nhật để chơi bóng đá.',
    },
  },
  '860c37a7-98c1-4636-94ed-444cca2e09be': {
    reason: 'Chuẩn hóa IPA và làm gọn nghĩa tiếng Việt cho "slight"',
    patch: {
      back_text: 'nhẹ, nhỏ, không đáng kể; mảnh khảnh',
      ipa: '/slaɪt/',
    },
  },
  'cc1efe9e-1894-4cd2-98b0-6566a7a52333': {
    reason: 'Chuẩn hóa IPA cho "bath"',
    patch: {
      ipa: '/bæθ/',
    },
  },
  'fe305b3e-ffd7-4d06-9306-56bee78f93a0': {
    reason: 'Chuẩn hóa IPA và ví dụ hiện đại cho "certainly"',
    patch: {
      part_of_speech: 'adverb',
      ipa: '/ˈsɝː.tən.li/',
      example_sentence: 'Practicing a little every day will certainly improve your fluency.',
      example_translation: 'Luyện tập một chút mỗi ngày chắc chắn sẽ cải thiện sự trôi chảy của bạn.',
    },
  },
  'feee119c-f482-47de-a4ce-b332e6a01ebc': {
    reason: 'Chuẩn hóa IPA Anh–Mỹ cho "elsewhere"',
    patch: {
      part_of_speech: 'adverb',
      ipa: '/ˌelsˈwer/',
      example_sentence: 'If this café is full, we can study somewhere quiet elsewhere.',
      example_translation: 'Nếu quán cà phê này kín chỗ, chúng ta có thể tìm một nơi yên tĩnh khác để học.',
    },
  },
};

/**
 * Curated overrides matched by lowercase front_text when a specific broken pattern is detected
 * (covers cards where IDs vary or appear across multiple decks).
 */
export const CURATED_BY_FRONT_LOWER: Record<
  string,
  {
    match?: (card: {
      back_text: string;
      part_of_speech: string | null;
      ipa: string | null;
      example_sentence: string | null;
      example_translation: string | null;
    }) => boolean;
    patch: Partial<CardMutableFields>;
    reason: string;
  }
> = {
  browser: {
    match: (c) => c.part_of_speech !== 'noun',
    reason: 'Sửa từ loại "browser" sang danh từ (noun)',
    patch: { part_of_speech: 'noun' },
  },
  would: {
    match: (c) => c.part_of_speech !== 'verb' || !c.example_sentence,
    reason: 'Sửa từ loại "would" sang động từ khiếm khuyết (verb) và bổ sung ví dụ',
    patch: {
      part_of_speech: 'verb',
      example_sentence: 'Would you like a cup of green tea while we review?',
      example_translation: 'Bạn có muốn một tách trà xanh trong lúc chúng ta ôn bài không?',
    },
  },
  of: {
    match: (c) => !c.example_sentence || !/\bof\b/i.test(c.example_sentence),
    reason: 'Thay câu ví dụ không chứa từ "of"',
    patch: {
      part_of_speech: 'preposition',
      example_sentence: 'She drank a glass of fresh orange juice before breakfast.',
      example_translation: 'Cô ấy uống một ly nước cam tươi trước bữa sáng.',
    },
  },
  should: {
    match: (c) => !c.example_sentence || !/\bshould\b/i.test(c.example_sentence),
    reason: 'Thay câu ví dụ dùng "shall" thay vì "should"',
    patch: {
      part_of_speech: 'verb',
      example_sentence: 'You should get at least seven hours of sleep every night.',
      example_translation: 'Bạn nên ngủ ít nhất bảy tiếng mỗi đêm.',
    },
  },
  shoe: {
    match: (c) => c.part_of_speech !== 'noun' || !/\bshoes?\b/i.test(c.example_sentence ?? ''),
    reason: 'Sửa POS "adjective" -> "noun" và câu ví dụ "shod" cho "shoe"',
    patch: {
      part_of_speech: 'noun',
      example_sentence: 'Please take off your shoes before stepping onto the wooden floor.',
      example_translation: 'Vui lòng tháo giày trước khi bước lên sàn gỗ.',
    },
  },
  exam: {
    match: (c) => c.part_of_speech !== 'noun' || !/\bexams?\b/i.test(c.example_sentence ?? ''),
    reason: 'Sửa POS "verb" -> "noun" và câu ví dụ dùng "examined" cho "exam"',
    patch: {
      part_of_speech: 'noun',
      ipa: '/ɪɡˈzæm/',
      example_sentence: 'She studied all week and passed her English exam with top marks.',
      example_translation: 'Cô ấy học suốt cả tuần và vượt qua kỳ thi tiếng Anh với điểm cao nhất.',
    },
  },
  gym: {
    match: (c) => !/\bgym\b/i.test(c.example_sentence ?? ''),
    reason: 'Thay câu ví dụ dùng "gymnastics" bằng câu chứa "gym"',
    patch: {
      part_of_speech: 'noun',
      example_sentence: 'He goes to the gym three mornings a week to stay fit.',
      example_translation: 'Anh ấy đến phòng tập thể dục ba buổi sáng mỗi tuần để giữ dáng.',
    },
  },
  relatively: {
    match: (c) => /có liên quan, có quan hệ với/i.test(c.back_text),
    reason: 'Sửa nghĩa dịch sai "có liên quan" -> "tương đối, khá" cho "relatively"',
    patch: {
      back_text: 'tương đối, khá (khi so sánh)',
      part_of_speech: 'adverb',
      ipa: '/ˈrel.ə.t̬ɪv.li/',
      example_sentence: 'The exam turned out to be relatively easy after a month of practice.',
      example_translation: 'Bài thi hóa ra tương đối dễ sau một tháng luyện tập.',
    },
  },
  representative: {
    match: (c) => /miêu tả, biểu hiện/i.test(c.back_text),
    reason: 'Sửa nghĩa dịch sai "miêu tả, biểu hiện" -> "người đại diện; tiêu biểu" cho "representative"',
    patch: {
      back_text: 'người đại diện; mang tính tiêu biểu',
      part_of_speech: 'noun',
      ipa: '/ˌrep.rɪˈzen.t̬ə.t̬ɪv/',
      example_sentence: 'A customer service representative will contact you within two hours.',
      example_translation: 'Một nhân viên đại diện chăm sóc khách hàng sẽ liên hệ với bạn trong vòng hai giờ.',
    },
  },
  charm: {
    match: (c) => /Nủm luần/i.test(c.example_translation ?? ''),
    reason: 'Sửa bản dịch máy hỏng "Nủm luần bâu charm" cho "charm"',
    patch: {
      example_sentence: 'The small coastal village has kept all of its traditional charm.',
      example_translation: 'Ngôi làng ven biển nhỏ bé vẫn giữ trọn nét quyến rũ truyền thống của mình.',
    },
  },
  shot: {
    match: (c) => /^Shot không tốn/i.test(c.example_translation ?? ''),
    reason: 'Sửa bản dịch sót chữ "Shot" cho "shot"',
    patch: {
      example_sentence: 'The photographer captured a stunning shot of the sunrise over the mountains.',
      example_translation: 'Nhiếp ảnh gia đã chụp được một bức ảnh tuyệt đẹp về bình minh trên dãy núi.',
    },
  },
  airline: {
    match: (c) => c.part_of_speech !== 'noun' || !c.ipa,
    reason: 'Chuẩn hóa POS (noun), IPA và ví dụ cho "airline"',
    patch: {
      part_of_speech: 'noun',
      ipa: '/ˈer.laɪn/',
      example_sentence: 'The airline offered a free meal voucher after the flight was delayed.',
      example_translation: 'Hãng hàng không đã tặng phiếu ăn miễn phí sau khi chuyến bay bị hoãn.',
    },
  },
  marketing: {
    match: (c) => c.part_of_speech !== 'noun' || !c.ipa,
    reason: 'Chuẩn hóa POS (noun), IPA và ví dụ cho "marketing"',
    patch: {
      part_of_speech: 'noun',
      ipa: '/ˈmɑːr.kə.t̬ɪŋ/',
      example_sentence: 'Digital marketing helps small brands reach customers around the world.',
      example_translation: 'Tiếp thị số giúp các thương hiệu nhỏ tiếp cận khách hàng trên toàn thế giới.',
    },
  },
  disappointing: {
    match: (c) => c.part_of_speech !== 'adjective' || !c.ipa,
    reason: 'Chuẩn hóa POS (adjective), IPA và ví dụ cho "disappointing"',
    patch: {
      back_text: 'đáng thất vọng, gây hụt hẫng',
      part_of_speech: 'adjective',
      ipa: '/ˌdɪs.əˈpɔɪn.t̬ɪŋ/',
      example_sentence: 'The team felt sad after a disappointing loss in the final match.',
      example_translation: 'Cả đội cảm thấy buồn sau trận thua đáng thất vọng ở chung kết.',
    },
  },
  environmental: {
    match: (c) => c.part_of_speech !== 'adjective' || !c.ipa,
    reason: 'Chuẩn hóa POS (adjective), IPA và ví dụ cho "environmental"',
    patch: {
      part_of_speech: 'adjective',
      ipa: '/ɪnˌvaɪ.rənˈmen.t̬əl/',
      example_sentence: 'Reducing plastic waste has a positive environmental impact.',
      example_translation: 'Giảm rác thải nhựa mang lại tác động tích cực đến môi trường.',
    },
  },
  surprisingly: {
    match: (c) => c.part_of_speech !== 'adverb' || !c.ipa,
    reason: 'Chuẩn hóa POS (adverb), nghĩa, IPA và ví dụ cho "surprisingly"',
    patch: {
      back_text: 'đáng ngạc nhiên thay, một cách bất ngờ',
      part_of_speech: 'adverb',
      ipa: '/sɚˈpraɪ.zɪŋ.li/',
      example_sentence: 'Surprisingly, the city streets were completely quiet on Sunday morning.',
      example_translation: 'Đáng ngạc nhiên thay, đường phố lại hoàn toàn yên tĩnh vào sáng Chủ nhật.',
    },
  },
  significantly: {
    match: (c) => !c.ipa || !c.example_sentence,
    reason: 'Chuẩn hóa nghĩa, IPA và ví dụ cho "significantly"',
    patch: {
      back_text: 'đáng kể, một cách rõ rệt',
      part_of_speech: 'adverb',
      ipa: '/sɪɡˈnɪf.ə.kənt.li/',
      example_sentence: 'Her listening score improved significantly after six weeks of daily practice.',
      example_translation: 'Điểm nghe của cô ấy đã cải thiện đáng kể sau sáu tuần luyện tập hàng ngày.',
    },
  },
  corporation: {
    match: (c) => !c.ipa || !c.example_sentence,
    reason: 'Bổ sung IPA và ví dụ cho "corporation"',
    patch: {
      part_of_speech: 'noun',
      ipa: '/ˌkɔːr.pəˈreɪ.ʃən/',
      example_sentence: 'She works as a financial analyst at a multinational corporation.',
      example_translation: 'Cô ấy làm chuyên viên phân tích tài chính tại một tập đoàn đa quốc gia.',
    },
  },
  implementation: {
    match: (c) => !c.ipa,
    reason: 'Bổ sung IPA chuẩn cho "implementation"',
    patch: {
      part_of_speech: 'noun',
      ipa: '/ˌɪm.plə.menˈteɪ.ʃən/',
    },
  },
  nearby: {
    match: (c) => !c.ipa || !c.example_translation,
    reason: 'Bổ sung IPA và bản dịch ví dụ cho "nearby"',
    patch: {
      ipa: '/ˌnɪrˈbaɪ/',
      example_sentence: 'He stopped at a nearby grocery store to pick up fresh fruit.',
      example_translation: 'Anh ấy ghé vào một cửa hàng tạp hóa gần đó để mua trái cây tươi.',
    },
  },
};

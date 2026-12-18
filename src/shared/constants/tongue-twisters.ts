export type TongueTwisterDifficulty = 'easy' | 'medium' | 'hard';

export interface TongueTwisterItem {
  id: string;
  text: string;
  translationVi: string;
  difficulty: TongueTwisterDifficulty;
  phonemeFocus: string;
  tipVi: string;
}

export const TONGUE_TWISTERS: TongueTwisterItem[] = [
  // EASY (7)
  {
    id: 'tt-easy-1',
    text: 'I scream, you scream, we all scream for ice cream.',
    translationVi: 'Tôi hét, bạn hét, tất cả chúng ta cùng reo lên vì kem.',
    difficulty: 'easy',
    phonemeFocus: '/s/ + /kr/ & nối âm',
    tipVi: 'Giữ rõ cụm phụ âm /skr/ trong "scream" và phân biệt ngữ điệu giữa "I scream" với "ice cream".',
  },
  {
    id: 'tt-easy-2',
    text: 'Four fine fresh fish for you.',
    translationVi: 'Bốn con cá tươi ngon dành cho bạn.',
    difficulty: 'easy',
    phonemeFocus: '/f/ vs /ʃ/',
    tipVi: 'Đặt nhẹ răng trên chạm môi dưới để bật âm gió /f/ rõ ràng, không lẫn với /p/.',
  },
  {
    id: 'tt-easy-3',
    text: 'Big black bugs bleed blue black blood.',
    translationVi: 'Những con bọ đen lớn chảy dòng máu đen xanh.',
    difficulty: 'easy',
    phonemeFocus: '/b/ & cụm /bl/',
    tipVi: 'Mím môi bật mạnh âm /b/, đưa đầu lưỡi lên ngay sau răng trên cho cụm /bl/.',
  },
  {
    id: 'tt-easy-4',
    text: 'Seven slick slimy snakes slowly sliding southward.',
    translationVi: 'Bảy con rắn trơn nhầy chậm rãi trườn về hướng nam.',
    difficulty: 'easy',
    phonemeFocus: '/s/ & /sl/',
    tipVi: 'Kéo nhẹ âm gió /s/ ở đầu mỗi từ, không thêm nguyên âm thừa giữa /s/ và /l/.',
  },
  {
    id: 'tt-easy-5',
    text: 'Eddie edited it.',
    translationVi: 'Eddie đã chỉnh sửa nó.',
    difficulty: 'easy',
    phonemeFocus: '/d/ vs /t/ & âm ngắn /ɪ/',
    tipVi: 'Luyện độ bật nhẹ của âm đuôi -ed (/ɪd/) và đọc nhanh mượt các âm tiết ngắn.',
  },
  {
    id: 'tt-easy-6',
    text: 'Fresh French fried fly fritters.',
    translationVi: 'Món bánh chiên kiểu Pháp tươi nóng.',
    difficulty: 'easy',
    phonemeFocus: '/fr/ vs /fl/',
    tipVi: 'Phân biệt rõ lúc lưỡi cong cho /fr/ (Fresh, French, fried) và đầu lưỡi chạm lợi cho /fl/ (fly).',
  },
  {
    id: 'tt-easy-7',
    text: 'Nine nice night nurses nursing nicely.',
    translationVi: 'Chín cô y tá ca đêm dễ thương đang chăm sóc tận tình.',
    difficulty: 'easy',
    phonemeFocus: '/n/ & nguyên âm /aɪ/ vs /ɜː/',
    tipVi: 'Giữ luồng hơi mũi đều cho âm /n/ và kéo đủ độ dài nguyên âm đôi /aɪ/ trong "nine, nice, night".',
  },

  // MEDIUM (7)
  {
    id: 'tt-med-1',
    text: 'She sells seashells by the seashore.',
    translationVi: 'Cô ấy bán những vỏ sò bên bờ biển.',
    difficulty: 'medium',
    phonemeFocus: '/s/ vs /ʃ/',
    tipVi: 'Chu môi đẩy hơi cho /ʃ/ (she, shells, shore) và cười nhẹ khép răng cho /s/ (sells, sea).',
  },
  {
    id: 'tt-med-2',
    text: 'Red lorry, yellow lorry, red lorry, yellow lorry.',
    translationVi: 'Xe tải đỏ, xe tải vàng, xe tải đỏ, xe tải vàng.',
    difficulty: 'medium',
    phonemeFocus: '/r/ vs /l/',
    tipVi: 'Âm /r/ cong đầu lưỡi về sau KHÔNG chạm vòm miệng; âm /l/ đầu lưỡi chạm sát chân răng trên.',
  },
  {
    id: 'tt-med-3',
    text: 'How much wood would a woodchuck chuck if a woodchuck could chuck wood?',
    translationVi: 'Một chú sóc đất sẽ ném được bao nhiêu gỗ nếu nó có thể ném gỗ?',
    difficulty: 'medium',
    phonemeFocus: '/w/ vs /tʃ/ & /ʊ/',
    tipVi: 'Tròn môi trước khi phát âm /w/ (wood, would) và bật dứt khoát âm /tʃ/ (chuck).',
  },
  {
    id: 'tt-med-4',
    text: 'Betty Botter bought some butter, but she said the butter is bitter.',
    translationVi: 'Betty Botter mua ít bơ, nhưng cô nói bơ này bị đắng.',
    difficulty: 'medium',
    phonemeFocus: '/b/ & /t/ vs nguyên âm /ʌ/ /ɪ/',
    tipVi: 'Phân biệt rõ "butter" (/ˈbʌt.ər/) và "bitter" (/ˈbɪt.ər/) khi tăng tốc độ.',
  },
  {
    id: 'tt-med-5',
    text: 'Which wristwatch is a Swiss wristwatch?',
    translationVi: 'Chiếc đồng hồ đeo tay nào là đồng hồ Thụy Sĩ?',
    difficulty: 'medium',
    phonemeFocus: '/w/ vs /r/ & /tʃ/ vs /s/',
    tipVi: 'Chữ "w" trong "wrist" là âm câm! Bắt đầu "wrist" trực tiếp bằng âm /r/ cong lưỡi.',
  },
  {
    id: 'tt-med-6',
    text: 'Fuzzy Wuzzy was a bear, Fuzzy Wuzzy had no hair.',
    translationVi: 'Fuzzy Wuzzy là một chú gấu, Fuzzy Wuzzy không có lông.',
    difficulty: 'medium',
    phonemeFocus: '/f/ /z/ /w/ & rung cổ họng',
    tipVi: 'Cảm nhận cổ họng rung mạnh ở âm /z/ trong "Fuzzy, Wuzzy, was" để không biến thành /s/.',
  },
  {
    id: 'tt-med-7',
    text: 'Whether the weather be fine, or whether the weather be not.',
    translationVi: 'Dù thời tiết có đẹp hay không đẹp.',
    difficulty: 'medium',
    phonemeFocus: '/w/ vs /ð/',
    tipVi: 'Đặt đầu lưỡi nhẹ giữa hai hàm răng và rung cổ họng cho âm /ð/ trong "whether, the, weather".',
  },

  // HARD (6)
  {
    id: 'tt-hard-1',
    text: 'Peter Piper picked a peck of pickled peppers.',
    translationVi: 'Peter Piper đã hái một đấu ớt ngâm muối.',
    difficulty: 'hard',
    phonemeFocus: '/p/ bật hơi (aspirated)',
    tipVi: 'Bật hơi mạnh ở mọi âm /p/ đầu từ (Peter, Piper, picked, peck, pickled, peppers) để tạo độ nảy tự nhiên.',
  },
  {
    id: 'tt-hard-2',
    text: 'Thirty-three thousand feathers on a thrushs throat.',
    translationVi: 'Ba mươi ba nghìn chiếc lông vũ trên cổ một chú chim hoét.',
    difficulty: 'hard',
    phonemeFocus: '/θ/ vs /ð/ & cụm /θr/',
    tipVi: 'Đặt lưỡi giữa hai răng cho âm gió vô thanh /θ/ (thirty, three, thousand, throat) rồi nhanh chóng kéo lưỡi về /r/.',
  },
  {
    id: 'tt-hard-3',
    text: 'Unique New York, you know you need unique New York.',
    translationVi: 'New York độc nhất vô nhị, bạn biết bạn cần một New York độc đáo.',
    difficulty: 'hard',
    phonemeFocus: '/j/ + /uː/ vs /n/ & âm cuối /k/',
    tipVi: 'Chú ý bật đủ âm cuối /k/ của "unique" và "York" để hai từ không bị dính nhòe vào nhau.',
  },
  {
    id: 'tt-hard-4',
    text: 'A proper copper coffee pot.',
    translationVi: 'Một chiếc bình pha cà phê bằng đồng chuẩn chỉnh.',
    difficulty: 'hard',
    phonemeFocus: '/p/ vs /k/ & /f/',
    tipVi: 'Chuyển đổi nhịp nhàng giữa âm môi /p/ (proper, pot), âm cuống lưỡi /k/ (copper, coffee) và âm gió /f/.',
  },
  {
    id: 'tt-hard-5',
    text: 'Six sleek swans swam swiftly southwards.',
    translationVi: 'Sáu chú thiên nga bóng mượt bơi nhanh về phương nam.',
    difficulty: 'hard',
    phonemeFocus: '/s/ + cụm /sl/ /sw/ /ks/',
    tipVi: 'Đọc rõ cụm kết thúc /ks/ trong "six" trước khi chuyển sang /sl/ (sleek) và /sw/ (swans, swam, swiftly).',
  },
  {
    id: 'tt-hard-6',
    text: 'The thirty-three thieves thought that they thrilled the throne throughout Thursday.',
    translationVi: 'Ba mươi ba tên trộm nghĩ rằng chúng đã làm rung chuyển ngai vàng suốt ngày thứ Năm.',
    difficulty: 'hard',
    phonemeFocus: '/θ/ vô thanh vs /ð/ hữu thanh',
    tipVi: 'Thử thách đỉnh cao cho cặp âm "th": rung cổ họng cho "the, that, they" và chỉ thổi hơi nhẹ cho "thirty, three, thieves, thought, thrilled, throne, throughout, Thursday".',
  },
];

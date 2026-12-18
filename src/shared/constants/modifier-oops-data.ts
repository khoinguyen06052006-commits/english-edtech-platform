export type ModifierSceneKey =
  | 'paper-plates'
  | 'walking-rain'
  | 'deer-antlers'
  | 'almost-drove'
  | 'highway-billboard'
  | 'syrup-pancakes'
  | 'mechanic-sunroof'
  | 'flying-lights'
  | 'coffee-running'
  | 'elephant-pajamas'
  | 'police-dress'
  | 'croissants-baked'
  | 'computer-crashed'
  | 'watch-walking'
  | 'barking-neighbor'
  | 'hungry-pizza'
  | 'sister-dog'
  | 'brushing-mirror';

export interface ModifierSlotOption {
  id: string;
  labelVi: string;
  resultingSentence: string;
  isCorrect: boolean;
}

export interface ModifierOopsItem {
  id: string;
  kind: 'misplaced' | 'dangling';
  sceneKey: ModifierSceneKey;
  wrongSentence: string;
  movableChunk: string;
  literalJokeVi: string;
  correctSentence: string;
  fixedExplanationVi: string;
  slots: [ModifierSlotOption, ModifierSlotOption, ModifierSlotOption];
}

export interface ScopeShifterSlot {
  positionIndex: number;
  sentenceWithAdverb: string;
  highlightedTarget: string;
  meaningVi: string;
  contrastHintVi: string;
}

export interface FocusingAdverbSet {
  id: string;
  adverb: 'only' | 'even' | 'just';
  baseWords: string[];
  contextVi: string;
  slots: ScopeShifterSlot[];
}

export const MODIFIER_OOPS_ITEMS: ModifierOopsItem[] = [
  {
    id: 'mo-01',
    kind: 'misplaced',
    sceneKey: 'paper-plates',
    wrongSentence: 'She served sandwiches to the children on paper plates.',
    movableChunk: 'on paper plates',
    literalJokeVi:
      'Đặt "on paper plates" ngay sau "the children" khiến câu có nghĩa: lũ trẻ ĐANG NGỒI TRÊN ĐĨA GIẤY để chờ ăn bánh mì kẹp! 🍽️👧👦',
    correctSentence: 'She served sandwiches on paper plates to the children.',
    fixedExplanationVi:
      'Cụm bổ nghĩa "on paper plates" phải đứng sát danh từ nó bổ nghĩa ("sandwiches") để bánh mì kẹp nằm trên đĩa giấy chứ không phải lũ trẻ.',
    slots: [
      {
        id: 'a',
        labelVi: 'Đặt ngay sau "sandwiches"',
        resultingSentence: 'She served sandwiches on paper plates to the children.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Đặt lên đầu câu trước "She"',
        resultingSentence: 'On paper plates, she served sandwiches to the children.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Giữ nguyên sau "the children"',
        resultingSentence: 'She served sandwiches to the children on paper plates.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-02',
    kind: 'dangling',
    sceneKey: 'walking-rain',
    wrongSentence: 'Walking to work, the rain started.',
    movableChunk: 'Walking to work',
    literalJokeVi:
      'Chủ ngữ ngay sau dấu phẩy là "the rain" → hóa ra CƠN MƯA đang xỏ giày đi bộ đi làm! 🌧️💼',
    correctSentence: 'While I was walking to work, the rain started.',
    fixedExplanationVi:
      'Dangling modifier (bổ ngữ treo): cụm V-ing ở đầu câu mặc định dùng chung chủ ngữ với mệnh đề chính — cần đưa rõ chủ ngữ người ("I") vào mệnh đề.',
    slots: [
      {
        id: 'a',
        labelVi: 'Thêm chủ ngữ thật ("While I was walking to work...")',
        resultingSentence: 'While I was walking to work, the rain started.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Chuyển ra cuối câu sau "started"',
        resultingSentence: 'The rain started walking to work.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Thêm dấu phẩy sau "rain"',
        resultingSentence: 'Walking to work, the rain, started.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-03',
    kind: 'misplaced',
    sceneKey: 'deer-antlers',
    wrongSentence: 'We saw a deer on the way to work with huge antlers.',
    movableChunk: 'with huge antlers',
    literalJokeVi:
      '"with huge antlers" dính vào "work" → tưởng như CHỖ LÀM VIỆC hoặc CON ĐƯỜNG ĐI LÀM mọc cặp sừng hươu khổng lồ! 🦌🏢',
    correctSentence: 'On the way to work, we saw a deer with huge antlers.',
    fixedExplanationVi:
      'Đặt "with huge antlers" kề sát ngay sau "a deer" và chuyển cụm trạng ngữ thời gian/nơi chốn "On the way to work" ra đầu câu cho gọn sạch.',
    slots: [
      {
        id: 'a',
        labelVi: 'Đưa "On the way to work" lên đầu để "with huge antlers" sát "a deer"',
        resultingSentence: 'On the way to work, we saw a deer with huge antlers.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Đặt "with huge antlers" ngay sau "We"',
        resultingSentence: 'We with huge antlers saw a deer on the way to work.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Đặt "with huge antlers" ngay trước "We"',
        resultingSentence: 'With huge antlers, we saw a deer on the way to work.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-04',
    kind: 'misplaced',
    sceneKey: 'almost-drove',
    wrongSentence: 'He almost drove his kids to school every day.',
    movableChunk: 'almost',
    literalJokeVi:
      '"almost" đứng trước "drove" nghĩa là: ngày nào ông ấy cũng SUÝT LÁI XE đưa con đi học... nhưng thực ra chưa lái ngày nào! 🚗❌',
    correctSentence: 'He drove his kids to school almost every day.',
    fixedExplanationVi:
      'Trạng từ mức độ ("almost", "nearly", "only") phải đứng ngay trước cụm nó muốn thu hẹp — ở đây là "almost every day" (hầu như mỗi ngày).',
    slots: [
      {
        id: 'a',
        labelVi: 'Đặt ngay trước "every day"',
        resultingSentence: 'He drove his kids to school almost every day.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Đặt ngay trước "his kids"',
        resultingSentence: 'He drove almost his kids to school every day.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Đặt đầu câu trước "He"',
        resultingSentence: 'Almost he drove his kids to school every day.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-05',
    kind: 'dangling',
    sceneKey: 'highway-billboard',
    wrongSentence: 'Driving down the highway, a giant billboard caught my eye.',
    movableChunk: 'Driving down the highway',
    literalJokeVi:
      'Chủ ngữ ngay sau dấu phẩy là "a giant billboard" → TẤM BIỂN QUẢNG CÁO KHỔNG LỒ đang tự cầm vô lăng phóng trên cao tốc! 🛣️🪧',
    correctSentence: 'Driving down the highway, I noticed a giant billboard.',
    fixedExplanationVi:
      'Ai đang lái xe? Chính là "I"! Đưa "I" làm chủ ngữ ngay sau dấu phẩy để mệnh đề phân từ gắn đúng chủ thể.',
    slots: [
      {
        id: 'a',
        labelVi: 'Đưa "I" làm chủ ngữ ngay sau dấu phẩy',
        resultingSentence: 'Driving down the highway, I noticed a giant billboard.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Đưa cụm ra sau "caught my eye"',
        resultingSentence: 'A giant billboard caught my eye driving down the highway.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Bỏ dấu phẩy giữa hai vế',
        resultingSentence: 'Driving down the highway a giant billboard caught my eye.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-06',
    kind: 'dangling',
    sceneKey: 'syrup-pancakes',
    wrongSentence: 'Covered in hot syrup, Emma loved the pancakes.',
    movableChunk: 'Covered in hot syrup',
    literalJokeVi:
      'Chủ ngữ sau dấu phẩy là "Emma" → EMMA ĐANG TẮM TRONG SI-RÔ NÓNG từ đầu tới chân rồi mới ăn bánh kếp! 🥞🍯',
    correctSentence: 'Emma loved the pancakes covered in hot syrup.',
    fixedExplanationVi:
      'Chính những chiếc bánh kếp ("the pancakes") mới được phủ si-rô nóng, nên cụm "covered in hot syrup" phải đứng ngay sát "the pancakes".',
    slots: [
      {
        id: 'a',
        labelVi: 'Đặt ngay sau "the pancakes"',
        resultingSentence: 'Emma loved the pancakes covered in hot syrup.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Đặt giữa "Emma" và "loved"',
        resultingSentence: 'Emma, covered in hot syrup, loved the pancakes.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Giữ nguyên đầu câu nhưng đổi sang "loving"',
        resultingSentence: 'Covered in hot syrup, Emma was loving the pancakes.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-07',
    kind: 'misplaced',
    sceneKey: 'mechanic-sunroof',
    wrongSentence: 'I bought a used car from a mechanic with a broken sunroof.',
    movableChunk: 'with a broken sunroof',
    literalJokeVi:
      'Nghe như ANH THỢ SỬA XE có một chiếc cửa sổ trời bị hỏng ngay trên đỉnh đầu anh ấy! 🔧🚗',
    correctSentence: 'I bought a used car with a broken sunroof from a mechanic.',
    fixedExplanationVi:
      'Chiếc xe cũ mới có cửa sổ trời hỏng — kéo cụm "with a broken sunroof" về dính liền ngay sau "a used car".',
    slots: [
      {
        id: 'a',
        labelVi: 'Đặt ngay sau "a used car"',
        resultingSentence: 'I bought a used car with a broken sunroof from a mechanic.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Đặt ngay đầu câu trước "I"',
        resultingSentence: 'With a broken sunroof, I bought a used car from a mechanic.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Đặt giữa "I" và "bought"',
        resultingSentence: 'I with a broken sunroof bought a used car from a mechanic.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-08',
    kind: 'dangling',
    sceneKey: 'flying-lights',
    wrongSentence: 'Flying over the city, the lights looked like stars.',
    movableChunk: 'Flying over the city',
    literalJokeVi:
      'Nghe như những ngọn đèn đường mọc cánh bay lơ lửng trên bầu trời thành phố! ✈️✨',
    correctSentence: 'Flying over the city, we saw lights that looked like stars.',
    fixedExplanationVi:
      'Con người ("we") đang ngồi trên máy bay bay qua thành phố, không phải ánh đèn — phải đưa "we" lên làm chủ ngữ ngay sau dấu phẩy.',
    slots: [
      {
        id: 'a',
        labelVi: 'Đưa "we" làm chủ ngữ chính ngay sau dấu phẩy',
        resultingSentence: 'Flying over the city, we saw lights that looked like stars.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Đặt "flying over the city" sau "stars"',
        resultingSentence: 'The lights looked like stars flying over the city.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Thay "looked" thành "were looking"',
        resultingSentence: 'Flying over the city, the lights were looking like stars.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-09',
    kind: 'dangling',
    sceneKey: 'coffee-running',
    wrongSentence: 'Running out the door, my coffee spilled everywhere.',
    movableChunk: 'Running out the door',
    literalJokeVi:
      'Hóa ra LY CÀ PHÊ mọc hai chân chạy vội ra khỏi cửa rồi tự té ngã! ☕🏃',
    correctSentence: 'Running out the door, I spilled my coffee everywhere.',
    fixedExplanationVi:
      'Đổi chủ ngữ sau dấu phẩy thành "I" để khớp với hành động "Running out the door".',
    slots: [
      {
        id: 'a',
        labelVi: 'Đưa "I" làm chủ ngữ sau dấu phẩy',
        resultingSentence: 'Running out the door, I spilled my coffee everywhere.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Chuyển cụm ra cuối câu',
        resultingSentence: 'My coffee spilled everywhere running out the door.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Thêm "suddenly" trước "my coffee"',
        resultingSentence: 'Running out the door, suddenly my coffee spilled.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-10',
    kind: 'misplaced',
    sceneKey: 'elephant-pajamas',
    wrongSentence: 'One morning I photographed an elephant in my pajamas.',
    movableChunk: 'in my pajamas',
    literalJokeVi:
      'Câu đùa bất hủ của Groucho Marx: CON VOI chui vừa vào bộ đồ ngủ pyjama của tôi bằng cách nào?! 🐘👕',
    correctSentence: 'One morning, while wearing my pajamas, I photographed an elephant.',
    fixedExplanationVi:
      'Gắn rõ cụm "wearing my pajamas" vào chủ ngữ "I" thay vì đặt cạnh "an elephant".',
    slots: [
      {
        id: 'a',
        labelVi: 'Gắn rõ vào chủ ngữ "I" ("while wearing my pajamas, I...")',
        resultingSentence: 'One morning, while wearing my pajamas, I photographed an elephant.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Giữ nguyên sau "elephant" thêm dấu chấm than',
        resultingSentence: 'One morning I photographed an elephant in my pajamas!',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Đặt sau "photographed"',
        resultingSentence: 'One morning I photographed in my pajamas an elephant.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-11',
    kind: 'misplaced',
    sceneKey: 'police-dress',
    wrongSentence: 'The thief was caught by the officer wearing a red evening gown.',
    movableChunk: 'wearing a red evening gown',
    literalJokeVi:
      'Đặt sau "the officer" nghe như ANH CẢNH SÁT mặc đầm dạ hội đỏ đi bắt trộm! 👮‍♂️👗',
    correctSentence: 'The thief wearing a red evening gown was caught by the officer.',
    fixedExplanationVi:
      'Kéo cụm phân từ "wearing a red evening gown" lại đứng kề ngay sau danh từ "The thief".',
    slots: [
      {
        id: 'a',
        labelVi: 'Đặt ngay sau "The thief"',
        resultingSentence: 'The thief wearing a red evening gown was caught by the officer.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Đặt sau "was caught"',
        resultingSentence: 'The thief was caught wearing a red evening gown by the officer.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Đặt lên trước "The officer"',
        resultingSentence: 'The thief was caught by wearing a red evening gown the officer.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-12',
    kind: 'dangling',
    sceneKey: 'croissants-baked',
    wrongSentence: 'Baked fresh every morning, customers adore our croissants.',
    movableChunk: 'Baked fresh every morning',
    literalJokeVi:
      'Chủ ngữ sau dấu phẩy là "customers" → KHÁCH HÀNG bị đem vào lò nướng mới tinh mỗi sáng! 🥐🔥',
    correctSentence: 'Customers adore our croissants, which are baked fresh every morning.',
    fixedExplanationVi:
      'Chỉ có bánh sừng bò ("croissants") mới được nướng mỗi sáng — gắn mệnh đề quan hệ hoặc đưa "Our croissants" lên làm chủ ngữ chính.',
    slots: [
      {
        id: 'a',
        labelVi: 'Gắn trực tiếp vào "our croissants"',
        resultingSentence: 'Customers adore our croissants, which are baked fresh every morning.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Đặt cụm sau "customers"',
        resultingSentence: 'Customers baked fresh every morning adore our croissants.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Đổi "adore" thành "love"',
        resultingSentence: 'Baked fresh every morning, customers love our croissants.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-13',
    kind: 'dangling',
    sceneKey: 'computer-crashed',
    wrongSentence: 'After finishing the final report, the laptop suddenly crashed.',
    movableChunk: 'After finishing the final report',
    literalJokeVi:
      'Nghe như CHIẾC LAPTOP tự viết xong bản báo cáo rồi mệt quá lăn ra ngất xỉu! 💻💥',
    correctSentence: 'After I finished the final report, the laptop suddenly crashed.',
    fixedExplanationVi:
      'Biến cụm rút gọn thành mệnh đề có đủ chủ ngữ người ("After I finished...") để tránh hiểu nhầm chiếc laptop tự viết báo cáo.',
    slots: [
      {
        id: 'a',
        labelVi: 'Bổ sung chủ ngữ người ("After I finished...")',
        resultingSentence: 'After I finished the final report, the laptop suddenly crashed.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Chuyển cụm ra sau "crashed"',
        resultingSentence: 'The laptop suddenly crashed after finishing the final report.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Bỏ từ "suddenly"',
        resultingSentence: 'After finishing the final report, the laptop crashed.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-14',
    kind: 'misplaced',
    sceneKey: 'watch-walking',
    wrongSentence: 'She found a gold watch walking her dog in the park.',
    movableChunk: 'walking her dog in the park',
    literalJokeVi:
      'Đặt sau "a gold watch" khiến câu nghĩa là CHIẾC ĐỒNG HỒ VÀNG đang dắt chó đi dạo ngoài công viên! ⌚🐕',
    correctSentence: 'While walking her dog in the park, she found a gold watch.',
    fixedExplanationVi:
      'Chuyển cụm hành động lên đầu câu đứng sát chủ ngữ "she" để rõ ai đang dắt chó đi dạo.',
    slots: [
      {
        id: 'a',
        labelVi: 'Đưa lên đầu câu sát chủ ngữ "she"',
        resultingSentence: 'While walking her dog in the park, she found a gold watch.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Thêm dấu phẩy trước "walking"',
        resultingSentence: 'She found a gold watch, walking her dog in the park.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Đổi "a gold watch" thành "the gold watch"',
        resultingSentence: 'She found the gold watch walking her dog in the park.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-15',
    kind: 'dangling',
    sceneKey: 'barking-neighbor',
    wrongSentence: 'Barking loudly at the mail carrier, the neighbor closed the gate.',
    movableChunk: 'Barking loudly at the mail carrier',
    literalJokeVi:
      'Hóa ra ÔNG HÀNG XÓM đứng sủa gâu gâu rất to vào anh đưa thư rồi đóng cổng! 🏡🗣️',
    correctSentence: 'While the dog was barking loudly at the mail carrier, the neighbor closed the gate.',
    fixedExplanationVi:
      'Con chó sủa còn ông hàng xóm đóng cổng — hai chủ ngữ khác nhau nên KHÔNG được rút gọn thành V-ing đầu câu.',
    slots: [
      {
        id: 'a',
        labelVi: 'Nêu rõ chủ ngữ "the dog" ("While the dog was barking...")',
        resultingSentence:
          'While the dog was barking loudly at the mail carrier, the neighbor closed the gate.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Chuyển cụm ra cuối câu',
        resultingSentence:
          'The neighbor closed the gate barking loudly at the mail carrier.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Bỏ chữ "loudly"',
        resultingSentence:
          'Barking at the mail carrier, the neighbor closed the gate.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-16',
    kind: 'dangling',
    sceneKey: 'hungry-pizza',
    wrongSentence: 'Hungry after a six-hour hike, the pizza disappeared in minutes.',
    movableChunk: 'Hungry after a six-hour hike',
    literalJokeVi:
      'Nghe như CHIẾC BÁNH PIZZA vừa đi leo núi 6 tiếng về rất đói bụng nên tự biến mất! 🍕⛰️',
    correctSentence: 'Hungry after a six-hour hike, we devoured the pizza in minutes.',
    fixedExplanationVi:
      'Tính từ "Hungry" chỉ miêu tả được con người ("we"), không thể gắn lên chủ ngữ vô tri "the pizza".',
    slots: [
      {
        id: 'a',
        labelVi: 'Đưa "we" lên làm chủ ngữ chính sau dấu phẩy',
        resultingSentence: 'Hungry after a six-hour hike, we devoured the pizza in minutes.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Chuyển cụm ra cuối câu',
        resultingSentence: 'The pizza disappeared in minutes, hungry after a six-hour hike.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Đổi "Hungry" thành "Starving"',
        resultingSentence: 'Starving after a six-hour hike, the pizza disappeared in minutes.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-17',
    kind: 'misplaced',
    sceneKey: 'sister-dog',
    wrongSentence: 'He gave a puppy to his sister that loves to chase tennis balls.',
    movableChunk: 'that loves to chase tennis balls',
    literalJokeVi:
      'Mệnh đề quan hệ đứng sau "his sister" → EM GÁI anh ấy thích chạy rượt bắt bóng tennis bằng miệng! 🎾🐶',
    correctSentence: 'He gave his sister a puppy that loves to chase tennis balls.',
    fixedExplanationVi:
      'Đảo cấu trúc "gave his sister a puppy" để "a puppy" đứng sát ngay trước "that loves to chase tennis balls".',
    slots: [
      {
        id: 'a',
        labelVi: 'Đưa "a puppy" đứng ngay trước "that loves..."',
        resultingSentence: 'He gave his sister a puppy that loves to chase tennis balls.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Đặt mệnh đề ngay sau "He"',
        resultingSentence: 'He that loves to chase tennis balls gave a puppy to his sister.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Đổi "that" thành "which"',
        resultingSentence: 'He gave a puppy to his sister which loves to chase tennis balls.',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'mo-18',
    kind: 'dangling',
    sceneKey: 'brushing-mirror',
    wrongSentence: 'While brushing my teeth, the bathroom mirror fogged up.',
    movableChunk: 'While brushing my teeth',
    literalJokeVi:
      'Chủ ngữ sau dấu phẩy là "the bathroom mirror" → CHIẾC GƯƠNG PHÒNG TẮM đang tự cầm bàn chải đánh răng hộ tôi! 🪥🪞',
    correctSentence: 'While I was brushing my teeth, the bathroom mirror fogged up.',
    fixedExplanationVi:
      'Cần viết đầy đủ chủ ngữ "I" ở vế đầu ("While I was brushing...") vì vế sau mang chủ ngữ khác ("the bathroom mirror").',
    slots: [
      {
        id: 'a',
        labelVi: 'Thêm rõ chủ ngữ "I" ("While I was brushing my teeth...")',
        resultingSentence: 'While I was brushing my teeth, the bathroom mirror fogged up.',
        isCorrect: true,
      },
      {
        id: 'b',
        labelVi: 'Chuyển cụm ra cuối câu',
        resultingSentence: 'The bathroom mirror fogged up while brushing my teeth.',
        isCorrect: false,
      },
      {
        id: 'c',
        labelVi: 'Bỏ chữ "While"',
        resultingSentence: 'Brushing my teeth, the bathroom mirror fogged up.',
        isCorrect: false,
      },
    ],
  },
];

export const FOCUSING_ADVERB_SETS: FocusingAdverbSet[] = [
  {
    id: 'fa-01',
    adverb: 'only',
    baseWords: ['He', 'saw', 'her', 'at the party.'],
    contextVi: 'Kinh điển nhất! Di chuyển "only" qua 4 khe để đổi hoàn toàn trọng tâm câu chuyện:',
    slots: [
      {
        positionIndex: 0,
        sentenceWithAdverb: 'Only he saw her at the party.',
        highlightedTarget: 'he',
        meaningVi: 'CHỈ MỖI ANH ẤY nhìn thấy cô ấy ở bữa tiệc (không ai khác thấy cả).',
        contrastHintVi: 'Loại trừ mọi người xem khác — duy nhất anh ấy trông thấy.',
      },
      {
        positionIndex: 1,
        sentenceWithAdverb: 'He only saw her at the party.',
        highlightedTarget: 'saw',
        meaningVi: 'Anh ấy CHỈ NHÌN THẤY cô ấy thôi (chứ không nói chuyện hay chào hỏi).',
        contrastHintVi: 'Thu hẹp hành động: chỉ nhìn từ xa, chưa tương tác thêm.',
      },
      {
        positionIndex: 2,
        sentenceWithAdverb: 'He saw only her at the party.',
        highlightedTarget: 'her',
        meaningVi: 'Anh ấy CHỈ NHÌN THẤY MỖI CÔ ẤY (không để ý hay gặp bất kỳ ai khác).',
        contrastHintVi: 'Thu hẹp đối tượng: trong mắt anh chỉ có mình cô ấy.',
      },
      {
        positionIndex: 3,
        sentenceWithAdverb: 'He saw her only at the party.',
        highlightedTarget: 'at the party',
        meaningVi: 'Anh ấy CHỈ GẶP CÔ ẤY Ở BỮA TIỆC (không gặp ở trường, quán cà phê hay nơi nào khác).',
        contrastHintVi: 'Thu hẹp địa điểm: duy nhất tại bữa tiệc đó.',
      },
    ],
  },
  {
    id: 'fa-02',
    adverb: 'only',
    baseWords: ['She', 'told', 'him', 'the secret.'],
    contextVi: 'Một bí mật có thể đổi nghĩa 180 độ tùy đèn spotlight "only" chiếu vào đâu:',
    slots: [
      {
        positionIndex: 0,
        sentenceWithAdverb: 'Only she told him the secret.',
        highlightedTarget: 'she',
        meaningVi: 'CHỈ CÓ MÌNH CÔ ẤY nói cho anh ta bí mật đó (không ai khác tiết lộ).',
        contrastHintVi: 'Nhấn mạnh người duy nhất làm lộ thông tin là cô ấy.',
      },
      {
        positionIndex: 1,
        sentenceWithAdverb: 'She only told him the secret.',
        highlightedTarget: 'told',
        meaningVi: 'Cô ấy CHỈ KỂ MIỆNG thôi (chứ không đưa bằng chứng hay viết ra).',
        contrastHintVi: 'Nhấn mạnh mức độ hành động chỉ dừng lại ở lời nói.',
      },
      {
        positionIndex: 2,
        sentenceWithAdverb: 'She told only him the secret.',
        highlightedTarget: 'him',
        meaningVi: 'Cô ấy CHỈ KỂ CHO MỖI ANH TA (tuyệt đối giấu kín với tất cả người khác).',
        contrastHintVi: 'Nhấn mạnh người nhận bí mật duy nhất là anh ấy.',
      },
      {
        positionIndex: 3,
        sentenceWithAdverb: 'She told him only the secret.',
        highlightedTarget: 'the secret',
        meaningVi: 'Cô ấy CHỈ NÓI MỖI BÍ MẬT ĐÓ (không kể thêm chuyện gì khác).',
        contrastHintVi: 'Thu hẹp phạm vi nội dung được chia sẻ.',
      },
    ],
  },
  {
    id: 'fa-03',
    adverb: 'only',
    baseWords: ['Tom', 'lent', 'Lisa', 'ten dollars.'],
    contextVi: 'Chuyện vay tiền giữa Tom và Lisa thay đổi hẳn sắc thái theo vị trí "only":',
    slots: [
      {
        positionIndex: 0,
        sentenceWithAdverb: 'Only Tom lent Lisa ten dollars.',
        highlightedTarget: 'Tom',
        meaningVi: 'CHỈ MỖI TOM cho Lisa mượn 10 đô (cả nhóm không ai khác giúp).',
        contrastHintVi: 'Nhấn mạnh Tom là người bạn duy nhất đứng ra cho vay.',
      },
      {
        positionIndex: 1,
        sentenceWithAdverb: 'Tom only lent Lisa ten dollars.',
        highlightedTarget: 'lent',
        meaningVi: 'Tom CHỈ CHO MƯỢN thôi (nhớ trả lại đấy, không phải tặng luôn!).',
        contrastHintVi: 'Đối lập giữa "cho mượn" (lent) với "tặng hẳn" (gave).',
      },
      {
        positionIndex: 2,
        sentenceWithAdverb: 'Tom lent only Lisa ten dollars.',
        highlightedTarget: 'Lisa',
        meaningVi: 'Tom CHỈ CHO MỖI LISA mượn 10 đô (không cho người khác mượn).',
        contrastHintVi: 'Ưu ái duy nhất Lisa.',
      },
      {
        positionIndex: 3,
        sentenceWithAdverb: 'Tom lent Lisa only ten dollars.',
        highlightedTarget: 'ten dollars',
        meaningVi: 'Tom chỉ cho Lisa mượn VỎN VẸN 10 ĐÔ (không phải 50 hay 100 đô).',
        contrastHintVi: 'Nhấn mạnh số tiền rất khiêm tốn.',
      },
    ],
  },
  {
    id: 'fa-04',
    adverb: 'even',
    baseWords: ['Anna', 'ate', 'spicy noodles', 'on Friday.'],
    contextVi: 'Từ nhấn mạnh bất ngờ "even" (thậm chí cả...) chiếu đèn vào ai sẽ tạo ngạc nhiên ở đó:',
    slots: [
      {
        positionIndex: 0,
        sentenceWithAdverb: 'Even Anna ate spicy noodles on Friday.',
        highlightedTarget: 'Anna',
        meaningVi: 'THẬM CHÍ CẢ ANNA (người vốn không ăn được cay!) cũng ăn mì cay vào thứ Sáu.',
        contrastHintVi: 'Bất ngờ nằm ở nhân vật Anna.',
      },
      {
        positionIndex: 1,
        sentenceWithAdverb: 'Anna even ate spicy noodles on Friday.',
        highlightedTarget: 'ate',
        meaningVi: 'Anna không chỉ ngửi hay nếm thử — cô ấy THẬM CHÍ ĐÃ ĂN HẾT mì cay!',
        contrastHintVi: 'Bất ngờ nằm ở hành động dám ăn thật.',
      },
      {
        positionIndex: 2,
        sentenceWithAdverb: 'Anna ate even spicy noodles on Friday.',
        highlightedTarget: 'spicy noodles',
        meaningVi: 'Hôm đó Anna ăn đủ món, THẬM CHÍ CẢ MÌ CAY cũng không chừa.',
        contrastHintVi: 'Bất ngờ nằm ở món ăn cực khó nhằn.',
      },
      {
        positionIndex: 3,
        sentenceWithAdverb: 'Anna ate spicy noodles even on Friday.',
        highlightedTarget: 'on Friday',
        meaningVi: 'Anna ăn mì cay suốt tuần, THẬM CHÍ VÀO CẢ THỨ SÁU (ngày ăn kiêng thường lệ).',
        contrastHintVi: 'Bất ngờ nằm ở thời điểm thứ Sáu.',
      },
    ],
  },
  {
    id: 'fa-05',
    adverb: 'just',
    baseWords: ['Mark', 'fixed', 'the old bike', 'yesterday.'],
    contextVi: 'Từ đa nghĩa "just" biến hóa giữa "chỉ", "vừa mới" và "đúng vào hôm qua":',
    slots: [
      {
        positionIndex: 0,
        sentenceWithAdverb: 'Just Mark fixed the old bike yesterday.',
        highlightedTarget: 'Mark',
        meaningVi: 'CHỈ MỖI MARK tự tay sửa chiếc xe đạp cũ (không có thợ nào phụ).',
        contrastHintVi: 'Nhấn mạnh một mình Mark tự làm.',
      },
      {
        positionIndex: 1,
        sentenceWithAdverb: 'Mark just fixed the old bike yesterday.',
        highlightedTarget: 'fixed',
        meaningVi: 'Mark CHỈ MỚI SỬA xong (hoặc chỉ sửa thôi, chưa sơn lại).',
        contrastHintVi: 'Nhấn mạnh hành động vừa mới hoàn thành / giới hạn ở việc sửa.',
      },
      {
        positionIndex: 2,
        sentenceWithAdverb: 'Mark fixed just the old bike yesterday.',
        highlightedTarget: 'the old bike',
        meaningVi: 'Mark CHỈ SỬA MỖI CHIẾC XE ĐẠP CŨ (chưa đụng tới xe máy hay đồ khác).',
        contrastHintVi: 'Thu hẹp đối tượng sửa chữa.',
      },
      {
        positionIndex: 3,
        sentenceWithAdverb: 'Mark fixed the old bike just yesterday.',
        highlightedTarget: 'yesterday',
        meaningVi: 'Mark sửa xong MỚI ĐÚNG HÔM QUA THÔI (vậy mà nay lại xì lốp rồi!).',
        contrastHintVi: 'Nhấn mạnh thời điểm mới tinh sát ngay hôm qua.',
      },
    ],
  },
  {
    id: 'fa-06',
    adverb: 'only',
    baseWords: ['We', 'invited', 'Sara', 'to dinner.'],
    contextVi: 'Kiểm tra phép lịch sự trong lời mời bằng cách dịch chuyển "only":',
    slots: [
      {
        positionIndex: 0,
        sentenceWithAdverb: 'Only we invited Sara to dinner.',
        highlightedTarget: 'we',
        meaningVi: 'CHỈ CÓ CHÚNG TÔI mời Sara đi ăn tối (không nhóm nào khác mời cô ấy).',
        contrastHintVi: 'Nhấn mạnh chủ nhà duy nhất mời Sara.',
      },
      {
        positionIndex: 1,
        sentenceWithAdverb: 'We only invited Sara to dinner.',
        highlightedTarget: 'invited',
        meaningVi: 'Chúng tôi CHỈ MỜI thôi (không ép buộc, hay chưa chắc cô ấy sẽ đến).',
        contrastHintVi: 'Nhấn mạnh hành động mới dừng ở lời mời.',
      },
      {
        positionIndex: 2,
        sentenceWithAdverb: 'We invited only Sara to dinner.',
        highlightedTarget: 'Sara',
        meaningVi: 'Chúng tôi CHỈ MỜI DUY NHẤT SARA (bữa tối riêng, không mời khách nào khác).',
        contrastHintVi: 'Thu hẹp danh sách khách mời chỉ còn 1 người.',
      },
      {
        positionIndex: 3,
        sentenceWithAdverb: 'We invited Sara only to dinner.',
        highlightedTarget: 'to dinner',
        meaningVi: 'Chúng tôi CHỈ MỜI SARA ĂN TỐI thôi (không mời đi xem phim hay tiệc sau đó).',
        contrastHintVi: 'Thu hẹp sự kiện được mời.',
      },
    ],
  },
  {
    id: 'fa-07',
    adverb: 'even',
    baseWords: ['I', 'read', 'the footnotes', 'before the exam.'],
    contextVi: 'Đèn spotlight "even" nhấn mạnh độ ôn bài cực kỳ chăm chỉ trước kỳ thi:',
    slots: [
      {
        positionIndex: 0,
        sentenceWithAdverb: 'Even I read the footnotes before the exam.',
        highlightedTarget: 'I',
        meaningVi: 'THẬM CHÍ NGAY CẢ TÔI (đứa vốn lười đọc kỹ nhất!) cũng đọc chú thích trước thi.',
        contrastHintVi: 'Nhấn mạnh sự thay đổi bất ngờ ở bản thân người nói.',
      },
      {
        positionIndex: 1,
        sentenceWithAdverb: 'I even read the footnotes before the exam.',
        highlightedTarget: 'read',
        meaningVi: 'Tôi không chỉ lướt mục lục — tôi THẬM CHÍ ĐỌC CẢ CHÚ THÍCH nhỏ xíu.',
        contrastHintVi: 'Nhấn mạnh mức độ chuẩn bị vượt mức bình thường.',
      },
      {
        positionIndex: 2,
        sentenceWithAdverb: 'I read even the footnotes before the exam.',
        highlightedTarget: 'the footnotes',
        meaningVi: 'Tôi đọc hết giáo trình, THẬM CHÍ KHÔNG BỎ SÓT CẢ PHẦN CHÚ THÍCH CUỐI TRANG.',
        contrastHintVi: 'Đánh mạnh vào chi tiết cực nhỏ là footnotes.',
      },
      {
        positionIndex: 3,
        sentenceWithAdverb: 'I read the footnotes even before the exam.',
        highlightedTarget: 'before the exam',
        meaningVi: 'Tôi đọc chú thích NGAY CẢ TRƯỚC KHI THI (chứ không đợi thi xong mới xem).',
        contrastHintVi: 'Nhấn mạnh sự chuẩn bị sớm trước giờ G.',
      },
    ],
  },
];

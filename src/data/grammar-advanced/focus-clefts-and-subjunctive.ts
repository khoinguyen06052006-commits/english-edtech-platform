import { GrammarExercise, GrammarTopic } from '@/core/entities/grammar.entity';

function ex(
  id: string,
  prompt: string,
  options: string[],
  correct_answer: string,
  explanation_vi: string,
  type: GrammarExercise['type'] = 'fill_blank'
): GrammarExercise {
  return { id, type, prompt, options, correct_answer, explanation_vi };
}

export const FOCUS_CLEFTS_AND_SUBJUNCTIVE_TOPICS: GrammarTopic[] = [
  {
    id: 'gr-adv-09',
    code: 'GR-ADV-09',
    cefrLevel: 'C1',
    category: '8. Nhấn mạnh, Đảo ngữ & Liên kết',
    slug: 'adv-end-focus-and-end-weight',
    titleEn: 'End-Focus & End-Weight Principle in Information Flow',
    titleVi: 'Nguyên lý Trọng tâm Cuối câu & Trọng lượng Cuối (End-Focus & End-Weight)',
    formula: 'Thông tin cũ / Chủ ngữ gọn (đầu câu) → Thông tin mới / Cụm dài nặng (cuối câu)',
    explanationVi:
      'Tiếng Anh tự nhiên luôn ưu tiên đặt thông tin quen thuộc, ngắn gọn ở đầu câu và dồn thông tin mới hoặc cụm danh từ dài ("nặng") về cuối câu (thường nhờ bị động, extraposition hoặc đảo vị trí) để câu mượt và dễ đọc.',
    examples: [
      {
        en: 'The project was delayed by an unexpected regulatory review of imported components.',
        vi: 'Dự án bị trì hoãn bởi một đợt rà soát pháp lý bất ngờ đối với linh kiện nhập khẩu.',
        highlight_phrase: 'was delayed by an unexpected regulatory review',
      },
      {
        en: 'It remains uncertain whether the revised treaty will satisfy all coastal states.',
        vi: 'Vẫn chưa chắc chắn liệu hiệp ước sửa đổi có làm hài lòng tất cả quốc gia ven biển hay không.',
        highlight_phrase: 'It remains uncertain whether',
      },
    ],
    commonMistakes:
      'Đặt một mệnh đề chủ ngữ dài 15–20 chữ ngay đầu câu khiến câu bị "nặng đầu" khó theo dõi ("That the rapidly expanding city failed to upgrade its drainage network surprised nobody" -> nên dùng "It surprised nobody that...").',
    exercises: [
      ex('adv09-1', 'The sentence that best applies the End-Weight principle is: ___', ['It amazed investors that the small studio doubled its global user base overnight.', 'That the small studio doubled its global user base overnight amazed investors.', 'Doubled its global user base overnight amazed investors the studio.', 'Investors that the small studio doubled user base amazed.'], 'It amazed investors that the small studio doubled its global user base overnight.', 'Dùng chủ ngữ giả "It" đẩy mệnh đề dài ra cuối câu giúp câu cân đối.'),
      ex('adv09-2', 'Passive voice is preferred in "The bridge was designed by a team of Swiss engineers specializing in seismic safety" ___', ['To move the long, new agent phrase to the end of the clause', 'Because active voice is grammatically impossible', 'To hide who built the bridge', 'To make the sentence shorter'], 'To move the long, new agent phrase to the end of the clause', 'Nguyên lý End-weight đẩy cụm tác nhân dài và chứa thông tin mới về cuối câu.'),
      ex('adv09-3', 'After "Solar adoption grew rapidly last year.", the most natural continuation is: ___', ['This surge was driven primarily by falling battery prices and tax credits.', 'Falling battery prices and tax credits drove this surge primarily.', 'Tax credits and prices falling drove surge this.', 'Driven by falling battery prices was this surge.'], 'This surge was driven primarily by falling battery prices and tax credits.', 'Đặt thông tin cũ "This surge" đầu câu và nguyên nhân mới dài hơn ở cuối câu.'),
      ex('adv09-4', '_____ remains a major challenge for aging rural hospitals.', ['Recruiting experienced specialists who are willing to relocate', 'It is recruiting experienced specialists', 'There is to recruit specialists', 'Recruit specialists'], 'Recruiting experienced specialists who are willing to relocate', 'Khi chưa dùng "It", danh động từ làm chủ ngữ cần đúng dạng V-ing, nhưng End-weight khuyên chuyển thành "It remains a major challenge to recruit...".'),
      ex('adv09-5', 'End-focus means English listeners naturally expect the _____ information at the end of a clause.', ['newest / most important', 'oldest / already known', 'shortest pronoun', 'auxiliary verb'], 'newest / most important', 'End-focus đặt thông tin mới và trọng tâm nhấn mạnh ở cuối mệnh đề.'),
    ],
    relatedVocabSlugs: ['academic-vocabulary'],
    position: 209,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-10',
    code: 'GR-ADV-10',
    cefrLevel: 'B2',
    category: '8. Nhấn mạnh, Đảo ngữ & Liên kết',
    slug: 'adv-it-cleft-contrastive-emphasis',
    titleEn: 'It-Cleft Sentences for Contrastive Emphasis',
    titleVi: 'Câu Chẻ với "It" (It-Cleft) Nhấn mạnh Đối lập',
    formula: 'It + is/was + [Thành phần nhấn mạnh] + that / who + [Phần còn lại của mệnh đề]',
    explanationVi:
      'It-cleft tách một câu đơn thành 2 vế để chiếu đèn sân khấu vào đúng đối tượng (chủ ngữ, tân ngữ, trạng ngữ thời gian/nơi chốn) nhằm đính chính hoặc nhấn mạnh sự đối lập.',
    examples: [
      {
        en: 'It was poor time management, not lack of talent, that derailed the launch.',
        vi: 'Chính quản lý thời gian kém, chứ không phải thiếu tài năng, đã làm chệch hướng buổi ra mắt.',
        highlight_phrase: 'It was poor time management, not lack of talent, that',
      },
      {
        en: 'It is only through consistent daily listening that pronunciation becomes intuitive.',
        vi: 'Chính chỉ thông qua việc nghe đều đặn hằng ngày mà phát âm mới trở nên tự nhiên.',
        highlight_phrase: 'It is only through consistent daily listening that',
      },
    ],
    commonMistakes:
      'Dùng "when/where" thay cho "that" khi nhấn mạnh cụm giới từ thời gian/nơi chốn ("It was in 2022 when..." -> chuẩn văn viết học thuật dùng "It was in 2022 that...").',
    exercises: [
      ex('adv10-1', 'It was the lead architect _____ spotted the structural flaw before construction.', ['who', 'which', 'what', 'whom'], 'who', 'Nhấn mạnh chủ ngữ chỉ người dùng "who" hoặc "that".'),
      ex('adv10-2', 'It was in Kyoto _____ she first fell in love with minimalist design.', ['that', 'which', 'what', 'whom'], 'that', 'Trong It-cleft nhấn mạnh cụm giới từ "in Kyoto", chuẩn dùng "that".'),
      ex('adv10-3', '_____ genuine curiosity, rather than exam pressure, that sustains lifelong learning.', ['It is', 'There is', 'What is', 'This is'], 'It is', 'Cấu trúc It-cleft mở đầu bằng "It is/was + X + that...".'),
      ex('adv10-4', 'It was only after reviewing the transcript _____ he realized the idiom’s meaning.', ['that', 'when', 'which', 'what'], 'that', 'Sau cụm trạng ngữ "only after..." trong It-cleft bắt buộc dùng "that".'),
      ex('adv10-5', 'It wasn’t the cost _____ deterred buyers, but the lengthy delivery time.', ['that', 'what', 'who', 'where'], 'that', 'Nhấn mạnh chủ ngữ chỉ vật dùng "that".'),
    ],
    relatedVocabSlugs: ['academic-vocabulary'],
    position: 210,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-11',
    code: 'GR-ADV-11',
    cefrLevel: 'B2',
    category: '8. Nhấn mạnh, Đảo ngữ & Liên kết',
    slug: 'adv-what-cleft-pseudo-cleft',
    titleEn: 'What-Cleft (Pseudo-Cleft) Sentences',
    titleVi: 'Câu Chẻ với "What" (What-Cleft / Pseudo-Cleft)',
    formula: 'What + S + V + is/was + [Nội dung nhấn mạnh / (to) V / that-clause]',
    explanationVi:
      'What-cleft ("Điều mà... chính là...") tạo sự hồi hộp rồi bật mí ý trọng tâm ở cuối câu — cực kỳ tự nhiên trong IELTS Speaking Part 3 và thuyết trình công sở.',
    examples: [
      {
        en: 'What sets fluent speakers apart is their comfort with natural collocations.',
        vi: 'Điều làm nên sự khác biệt của người nói trôi chảy chính là sự thoải mái với các cụm từ cố định tự nhiên.',
        highlight_phrase: 'What sets fluent speakers apart is',
      },
      {
        en: 'What the team needs right now is a clear priority list.',
        vi: 'Điều nhóm cần ngay lúc này là một danh sách ưu tiên rõ ràng.',
        highlight_phrase: 'What the team needs right now is',
      },
    ],
    commonMistakes:
      'Quên động từ "is/was" nối giữa mệnh đề What và phần giải thích ("What I like most swimming" -> sai; phải có "is": "What I like most is swimming").',
    exercises: [
      ex('adv11-1', '_____ distinguishes top mentors is their ability to listen without judgment.', ['What', 'That', 'Which', 'It'], 'What', 'Mở đầu What-cleft dùng "What" (= The thing that).'),
      ex('adv11-2', 'What we did next _____ to double-check every citation in the appendix.', ['was', 'were', 'are', 'did'], 'was', 'Mệnh đề What làm chủ ngữ số ít, hòa hợp thì quá khứ -> "was".'),
      ex('adv11-3', 'What really surprised the audience _____ the simplicity of the prototype.', ['was', 'were', 'being', 'has'], 'was', 'Danh từ nhấn mạnh số ít "the simplicity" đi với "was".'),
      ex('adv11-4', 'What matters most in spaced repetition _____ daily consistency.', ['is', 'are', 'that is', 'it is'], 'is', 'Sau mệnh đề What không chèn thêm "it" -> chỉ dùng "is".'),
      ex('adv11-5', 'What she wants to achieve this year _____ speaking confidently in meetings.', ['is', 'being', 'to be is', 'that'], 'is', 'Cấu trúc "What S + V + is + V-ing / to-V".'),
    ],
    relatedVocabSlugs: ['business-english'],
    position: 211,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-12',
    code: 'GR-ADV-12',
    cefrLevel: 'C1',
    category: '8. Nhấn mạnh, Đảo ngữ & Liên kết',
    slug: 'adv-all-cleft-and-reason-clefts',
    titleEn: 'All-Cleft & The-Reason/Thing-Why Cleft Structures',
    titleVi: 'Câu Chẻ với "All" & "The thing/reason/place" (All-Cleft)',
    formula: 'All (that) + S + V + is/was + (to) V / NP | The reason (why) + Clause + is that + Clause',
    explanationVi:
      'All-cleft nhấn mạnh tính duy nhất ("Tất cả những gì... chỉ là..."). Bên cạnh đó, "The reason (why)... is that..." giúp giải thích nguyên nhân trang trọng mà không mắc lỗi lặp "because".',
    examples: [
      {
        en: 'All you need to keep your streak alive is ten focused minutes a day.',
        vi: 'Tất cả những gì bạn cần để giữ chuỗi ngày học chỉ là mười phút tập trung mỗi ngày.',
        highlight_phrase: 'All you need to keep your streak alive is',
      },
      {
        en: 'The main reason why learners plateau is that they stop encountering new contexts.',
        vi: 'Lý do chính khiến người học chững lại là họ ngừng tiếp xúc với các ngữ cảnh mới.',
        highlight_phrase: 'The main reason why learners plateau is that',
      },
    ],
    commonMistakes:
      'Viết "The reason why ... is because ..." (lỗi dư thừa ngữ nghĩa trong IELTS/TOEFL — phải thay "because" bằng "that").',
    exercises: [
      ex('adv12-1', '_____ I want right now is a quiet cup of green tea.', ['All', 'What all', 'Everything what', 'It'], 'All', '"All (that) I want is..." nhấn mạnh điều duy nhất mong muốn.'),
      ex('adv12-2', 'The primary reason why the campaign succeeded is _____ it resonated locally.', ['that', 'because', 'why', 'what'], 'that', 'Trong văn viết chuẩn: "The reason (why)... is that...", tránh "is because".'),
      ex('adv12-3', 'All the technician had to do _____ restart the router and update firmware.', ['was', 'were', 'did', 'is to be'], 'was', 'Chủ ngữ "All + S + had to do" chia số ít quá khứ -> "was".'),
      ex('adv12-4', 'The one thing _____ truly accelerates vocabulary recall is active retrieval.', ['that', 'what', 'whom', 'where'], 'that', 'Sau "The one thing" dùng đại từ quan hệ "that", không dùng "what".'),
      ex('adv12-5', 'All we ask _____ that every participant respect the speaking time limit.', ['is', 'are', 'was being', 'it is'], 'is', '"All we ask is that..." không chèn đại từ "it".'),
    ],
    relatedVocabSlugs: ['business-english'],
    position: 212,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-13',
    code: 'GR-ADV-13',
    cefrLevel: 'C1',
    category: '3. Động từ khuyết thiếu & Thức',
    slug: 'adv-mandative-subjunctive-verbs',
    titleEn: 'Mandative Subjunctive after Verbs of Demand & Proposal',
    titleVi: 'Thức Giả định Mệnh lệnh sau Động từ (Suggest, Insist, Recommend that S + V0)',
    formula: 'S1 + suggest / recommend / insist / demand / propose + that + S2 + (not) + V0 (nguyên thể)',
    explanationVi:
      'Trong tiếng Anh học thuật (đặc biệt Anh-Mỹ và văn bản pháp lý/công sở), mệnh đề "that" sau các động từ đề nghị/yêu cầu dùng động từ nguyên thể không "to" (kể cả khi chủ ngữ là he/she/it hay bối cảnh quá khứ) và phủ định trực tiếp bằng "not + V0".',
    examples: [
      {
        en: 'The ethics panel insisted that every researcher disclose potential conflicts of interest.',
        vi: 'Hội đồng đạo đức yêu cầu kiên quyết rằng mọi nhà nghiên cứu phải công khai xung đột lợi ích tiềm ẩn.',
        highlight_phrase: 'insisted that every researcher disclose',
      },
      {
        en: 'Her coach recommended that she not rush through complex listening passages.',
        vi: 'Huấn luyện viên khuyên cô ấy không nên đọc lướt quá vội các bài nghe phức tạp.',
        highlight_phrase: 'recommended that she not rush',
      },
    ],
    commonMistakes:
      'Chia "-s/-ed" hoặc thêm "don\'t/doesn\'t" trong mệnh đề giả định ("suggested that he goes / doesn\'t go" -> phải là "that he go / that he not go").',
    exercises: [
      ex('adv13-1', 'The compliance officer demanded that the report _____ submitted before noon.', ['be', 'is', 'was', 'being'], 'be', 'Bị động thức giả định dùng "be + V3" bất kể thì của mệnh đề chính.'),
      ex('adv13-2', 'We strongly recommend that each candidate _____ a mock interview beforehand.', ['complete', 'completes', 'completed', 'completing'], 'complete', 'Sau "recommend that + S số ít" vẫn giữ động từ nguyên mẫu "complete".'),
      ex('adv13-3', 'The doctor advised that the patient _____ strenuous exercise for two weeks.', ['not resume', "doesn't resume", "didn't resume", 'no resumes'], 'not resume', 'Phủ định thức giả định đặt "not" ngay trước động từ nguyên mẫu (không dùng do/does).'),
      ex('adv13-4', 'Board members proposed that the branch _____ its operating hours on Saturdays.', ['extend', 'extends', 'extended', 'extending'], 'extend', '"Propose that + S + V0" -> "extend".'),
      ex('adv13-5', 'The treaty stipulates that member nations _____ transparent emissions data.', ['publish', 'publishes', 'published', 'will publishes'], 'publish', '"Stipulate that" (quy định rằng) đi với thức giả định V0.'),
    ],
    relatedVocabSlugs: ['business-english', 'academic-vocabulary'],
    position: 213,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-14',
    code: 'GR-ADV-14',
    cefrLevel: 'C1',
    category: '3. Động từ khuyết thiếu & Thức',
    slug: 'adv-mandative-subjunctive-adjectives-nouns',
    titleEn: 'Mandative Subjunctive after Adjectives & Nouns (Imperative, Essential, Proposal)',
    titleVi: 'Thức Giả định sau Tính từ & Danh từ (It is imperative/essential that S + V0)',
    formula: 'It is imperative / vital / essential / crucial + that + S + (not) + V0',
    explanationVi:
      'Không chỉ sau động từ, thức giả định còn xuất hiện dày đặc sau các tính từ cấp bách ("imperative, essential, vital, advisable") và danh từ tương ứng ("recommendation, requirement, stipulation").',
    examples: [
      {
        en: 'It is imperative that public infrastructure remain resilient during extreme storms.',
        vi: 'Điều tối quan trọng là hạ tầng công cộng phải duy trì sức chống chịu trong các cơn bão cực đoan.',
        highlight_phrase: 'imperative that public infrastructure remain',
      },
      {
        en: 'The stipulation that all interns attend safety training applies company-wide.',
        vi: 'Quy định rằng mọi thực tập sinh phải tham gia tập huấn an toàn áp dụng toàn công ty.',
        highlight_phrase: 'stipulation that all interns attend',
      },
    ],
    commonMistakes:
      'Nhầm "It is essential that he is..." (văn nói) với chuẩn học thuật C1/IELTS "It is essential that he be...".',
    exercises: [
      ex('adv14-1', 'It is vital that every backup server _____ tested weekly.', ['be', 'is', 'was', 'were being'], 'be', 'Sau "It is vital that + S" dùng nguyên thể "be".'),
      ex('adv14-2', 'It was crucial that the spokesperson _____ calm throughout the press briefing.', ['remain', 'remains', 'remained', 'remaining'], 'remain', 'Ngay cả khi mệnh đề chính ở quá khứ ("It was crucial"), động từ giả định vẫn là V0 ("remain").'),
      ex('adv14-3', 'Our recommendation that the policy _____ revised gained unanimous support.', ['be', 'is', 'was', 'has been'], 'be', 'Sau danh từ "recommendation that" dùng thức giả định "be revised".'),
      ex('adv14-4', 'It is advisable that travelers _____ copies of essential documents offline.', ['keep', 'keeps', 'kept', 'keeping'], 'keep', '"It is advisable that + S + V0".'),
      ex('adv14-5', 'It is essential that confidential client data _____ shared on public Wi-Fi.', ['not be', "isn't", "wasn't", "doesn't be"], 'not be', 'Phủ định bị động thức giả định là "not be + V3".'),
    ],
    relatedVocabSlugs: ['academic-vocabulary'],
    position: 214,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-15',
    code: 'GR-ADV-15',
    cefrLevel: 'B2',
    category: '7. Cấu trúc câu & Mệnh đề',
    slug: 'adv-extraposition-preparatory-it',
    titleEn: 'Subject Extraposition with Preparatory "It"',
    titleVi: 'Đẩy Chủ ngữ Dài với Chủ ngữ Giả "It" (Extraposition)',
    formula: 'It + be/seem/appear + Adj/Noun + (for sb) + to-V / that-clause / whether-clause',
    explanationVi:
      'Extraposition dùng đại từ hình thức "It" giữ chỗ ở đầu câu để đẩy chủ ngữ thực (một mệnh đề "that", "whether" hoặc cụm "to-V" dài) ra phía sau, giúp câu tự nhiên và tuân thủ nguyên lý End-weight.',
    examples: [
      {
        en: 'It is widely acknowledged that early literacy shapes long-term academic outcomes.',
        vi: 'Người ta thừa nhận rộng rãi rằng khả năng đọc viết sớm định hình kết quả học tập dài hạn.',
        highlight_phrase: 'It is widely acknowledged that',
      },
      {
        en: 'It takes patience for adult learners to retrain deeply ingrained pronunciation habits.',
        vi: 'Cần sự kiên nhẫn để người học trưởng thành rèn lại những thói quen phát âm đã ăn sâu.',
        highlight_phrase: 'It takes patience for adult learners to retrain',
      },
    ],
    commonMistakes:
      'Bỏ sót chủ ngữ giả "It" kiểu dịch từng từ từ tiếng Việt ("Is very important to learn collocations" -> sai; bắt buộc có "It is very important...").',
    exercises: [
      ex('adv15-1', '_____ is encouraging to see how quickly students embrace active recall.', ['It', 'There', 'That', 'What'], 'It', 'Dùng chủ ngữ giả "It" trước "is + adj + to-V".'),
      ex('adv15-2', 'It remains unclear _____ the new regulation will take effect in July.', ['whether', 'that if', 'what', 'which'], 'whether', 'Với tính từ nghi vấn/chưa chắc chắn ("unclear"), dùng "whether".'),
      ex('adv15-3', 'It is no use _____ over missed opportunities when we can improve today.', ['complaining', 'to complain', 'complain', 'complained'], 'complaining', 'Cấu trúc ngoại lệ cố định với V-ing: "It is no use / no good + V-ing".'),
      ex('adv15-4', 'It surprised the entire department _____ she completed the migration ahead of time.', ['that', 'what', 'which', 'for'], 'that', 'Mệnh đề trần thuật làm chủ ngữ thực được mở đầu bằng "that".'),
      ex('adv15-5', 'It is essential _____ new hires to complete onboarding before accessing production.', ['for', 'of', 'to', 'with'], 'for', 'Giới từ chỉ đối tượng thực hiện hành động sau tính từ thông thường là "for sb to V".'),
    ],
    relatedVocabSlugs: ['academic-vocabulary'],
    position: 215,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-16',
    code: 'GR-ADV-16',
    cefrLevel: 'C1',
    category: '7. Cấu trúc câu & Mệnh đề',
    slug: 'adv-object-extraposition-find-make-it',
    titleEn: 'Object Extraposition: Find / Make / Consider It + Adj + To-V / That',
    titleVi: 'Tân ngữ Giả "It" (Find / Make / Consider / Deem it + Adj + to-V)',
    formula: 'S + find / make / consider / deem / think + it + Adj/Noun + to-V / that-clause',
    explanationVi:
      'Khi tân ngữ của các động từ "find, make, consider, deem, feel" là một cụm "to-V" hay mệnh đề "that" đi kèm bổ ngữ tính từ, tiếng Anh BẮT BUỘC phải chèn tân ngữ giả "it" ngay sau động từ.',
    examples: [
      {
        en: 'Spaced flashcards make it remarkably easy to retain technical terminology.',
        vi: 'Thẻ ghi nhớ ngắt quãng khiến việc lưu giữ thuật ngữ chuyên ngành trở nên dễ dàng đáng kinh ngạc.',
        highlight_phrase: 'make it remarkably easy to retain',
      },
      {
        en: 'Many commuters find it relaxing to listen to graded English stories on the train.',
        vi: 'Nhiều người đi làm thấy thật thư giãn khi nghe truyện tiếng Anh phân cấp trên tàu.',
        highlight_phrase: 'find it relaxing to listen',
      },
    ],
    commonMistakes:
      'Quên chữ "it" ("This app makes easy to learn", "I find difficult to pronounce th" -> BẮT BUỘC phải có "it": "makes it easy to learn", "find it difficult to pronounce").',
    exercises: [
      ex('adv16-1', 'Interactive audio transcripts make _____ far easier to catch connected speech.', ['it', 'that', 'this', 'them'], 'it', 'Cấu trúc bắt buộc: "make + it + adj + to-V".'),
      ex('adv16-2', 'The committee deemed _____ necessary to consult independent climate scientists.', ['it', 'that', 'there', 'what'], 'it', '"Deem it + adj + to-V" = đánh giá/xem là cần thiết để làm gì.'),
      ex('adv16-3', 'I owe _____ to my high school teacher that I developed a love for reading.', ['it', 'this', 'what', 'there'], 'it', 'Cụm cố định: "owe it to sb that..." (nhờ có ai đó mà...).'),
      ex('adv16-4', 'Do not take _____ for granted that every listener knows regional acronyms.', ['it', 'that', 'them', 'there'], 'it', 'Thành ngữ chuẩn: "take it for granted that..." (coi điều gì là hiển nhiên).'),
      ex('adv16-5', 'Most beginners find _____ challenging to distinguish /r/ and /l/ at full speed.', ['it', 'very', 'that is', 'to be'], 'it', '"Find it + adj + to-V" bắt buộc có tân ngữ giả "it".'),
    ],
    relatedVocabSlugs: ['business-english', 'academic-vocabulary'],
    position: 216,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
];

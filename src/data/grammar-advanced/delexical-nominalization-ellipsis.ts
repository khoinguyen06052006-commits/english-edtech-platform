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

export const DELEXICAL_NOMINALIZATION_ELLIPSIS_TOPICS: GrammarTopic[] = [
  {
    id: 'gr-adv-17',
    code: 'GR-ADV-17',
    cefrLevel: 'B2',
    category: '1. Từ loại & Cụm từ',
    slug: 'adv-delexical-verbs-have-take',
    titleEn: 'Delexical Verbs: Natural "Have" & "Take" Frames',
    titleVi: 'Động từ Rỗng nghĩa (Delexical Verbs): Cụm tự nhiên với Have & Take',
    formula: 'have + a (adj) + Noun (have a quick look, have a chat) | take + a (adj) + Noun (take a risk, take responsibility)',
    explanationVi:
      'Động từ rỗng nghĩa (Delexical verbs) như "have, take" tự bản thân mang ít nghĩa mà chuyển trọng tâm nghĩa sang danh từ đi sau — nhờ vậy người bản xứ có thể chen tính từ bổ nghĩa ("have a productive discussion") rất linh hoạt.',
    examples: [
      {
        en: 'Let’s have a brief look at the updated layout before sending it to the client.',
        vi: 'Hãy xem lướt nhanh bố cục mới cập nhật trước khi gửi cho khách hàng.',
        highlight_phrase: 'have a brief look',
      },
      {
        en: 'Founders often have to take calculated risks to enter emerging markets.',
        vi: 'Các nhà sáng lập thường phải chấp nhận những rủi ro có tính toán để bước vào thị trường mới nổi.',
        highlight_phrase: 'take calculated risks',
      },
    ],
    commonMistakes:
      'Dùng sai cặp động từ do dịch từng chữ tiếng Việt ("do a shower" -> sai, phải là "take/have a shower"; "make a rest" -> "have/take a rest").',
    exercises: [
      ex('adv17-1', 'Before finalizing the lease, you should _____ a close look at clause five.', ['have', 'do', 'make', 'go'], 'have', 'Cụm chuẩn: "have/take a close look at" (xem xét kỹ).'),
      ex('adv17-2', 'She decided to _____ the initiative and draft a clearer onboarding guide.', ['take', 'do', 'give', 'go'], 'take', '"Take the initiative" = chủ động tiên phong.'),
      ex('adv17-3', 'We _____ a remarkably constructive conversation with the product team.', ['had', 'did', 'made', 'went'], 'had', '"Have a conversation/discussion/chat" dùng với "have".'),
      ex('adv17-4', 'Wait a moment—let me _____ a deep breath before presenting.', ['take', 'make', 'do', 'give'], 'take', '"Take a deep breath" = hít một hơi thật sâu.'),
      ex('adv17-5', 'Native speakers prefer "have a warm shower" over "shower" because ___', ['Adding an adjective to the noun makes the description more vivid and natural', 'Because "shower" cannot be used as a verb', 'Because "have" is always more formal', 'Because verbs cannot take adverbs'], 'Adding an adjective to the noun makes the description more vivid and natural', 'Cấu trúc delexical cho phép thêm tính từ (warm, quick, constructive) mượt mà.'),
    ],
    relatedVocabSlugs: ['business-english', 'daily-phrasal-verbs'],
    position: 217,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-18',
    code: 'GR-ADV-18',
    cefrLevel: 'B2',
    category: '1. Từ loại & Cụm từ',
    slug: 'adv-delexical-verbs-make-vs-do',
    titleEn: 'Delexical Precision: "Make" vs "Do" in Professional English',
    titleVi: 'Phân biệt Chuyên sâu "Make" vs "Do" trong Giao tiếp & Công sở',
    formula: 'MAKE (tạo ra / quyết định / kết quả: make progress, make a concession) | DO (thực hiện nhiệm vụ / nghiên cứu: do research, do damage)',
    explanationVi:
      '"Make" thường gắn với việc tạo ra cái mới, đưa ra quyết định, lời hứa hay thay đổi ("make an effort, make sense, make a breakthrough"). "Do" gắn với công việc, nghiên cứu, tác động ("do research, do business, do justice to").',
    examples: [
      {
        en: 'Both parties had to make reasonable concessions to close the agreement.',
        vi: 'Cả hai bên đều phải nhượng bộ hợp lý để chốt thỏa thuận.',
        highlight_phrase: 'make reasonable concessions',
      },
      {
        en: 'Photos rarely do justice to the sheer scale of Son Doong Cave.',
        vi: 'Ảnh chụp hiếm khi lột tả xứng tầm quy mô hùng vĩ của hang Sơn Đoòng.',
        highlight_phrase: 'do justice to',
      },
    ],
    commonMistakes:
      'Viết "make research", "make homework", "do a mistake", "do a decision" (chuẩn: "do research", "do homework", "make a mistake", "make a decision").',
    exercises: [
      ex('adv18-1', 'Our lab will _____ extensive market research before launching the wearable.', ['do', 'make', 'take', 'give'], 'do', '"Do research" (không dùng "make research").'),
      ex('adv18-2', 'Steady daily reading helps learners _____ tangible progress within months.', ['make', 'do', 'go', 'give'], 'make', '"Make progress" = đạt tiến bộ.'),
      ex('adv18-3', 'Unchecked misinformation can _____ lasting damage to public trust.', ['do', 'make', 'take', 'go'], 'do', '"Do damage / harm to" dùng với "do".'),
      ex('adv18-4', 'Could you _____ me a quick favor and proofread this abstract?', ['do', 'make', 'have', 'take'], 'do', '"Do somebody a favor" = giúp ai một việc.'),
      ex('adv18-5', 'The engineer _____ a compelling case for upgrading the cooling unit.', ['made', 'did', 'took', 'went'], 'made', '"Make a case for" = đưa ra lập luận thuyết phục cho điều gì.'),
    ],
    relatedVocabSlugs: ['business-english'],
    position: 218,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-19',
    code: 'GR-ADV-19',
    cefrLevel: 'B2',
    category: '1. Từ loại & Cụm từ',
    slug: 'adv-delexical-verbs-give-and-go',
    titleEn: 'Delexical Verbs: "Give" & "Go" Idiomatic Frames',
    titleVi: 'Động từ Rỗng nghĩa: Cụm đắt giá với "Give" & "Go"',
    formula: 'give + (sb) + Noun (give rise to, give priority to, give a sigh) | go + Adj / V-ing (go bankrupt, go unnoticed, go hiking)',
    explanationVi:
      '"Give" kết hợp mượt mà với danh từ hành động/cảm xúc ("give a presentation, give consideration to, give rise to"). "Go" mô tả chuyển trạng thái (thường tiêu cực hoặc biến đổi mạnh: "go viral, go bankrupt, go unnoticed") và hoạt động giải trí ("go cycling").',
    examples: [
      {
        en: 'Rapid urbanization has given rise to innovative micro-housing concepts.',
        vi: 'Đô thị hóa nhanh đã làm nảy sinh những ý tưởng nhà ở siêu nhỏ sáng tạo.',
        highlight_phrase: 'given rise to',
      },
      {
        en: 'Her quiet behind-the-scenes mentoring did not go unnoticed by leadership.',
        vi: 'Sự dìu dắt thầm lặng phía sau hậu trường của cô ấy không hề bị ban lãnh đạo bỏ qua.',
        highlight_phrase: 'go unnoticed',
      },
    ],
    commonMistakes:
      'Dùng "become bankrupt / become viral" thay vì cụm tự nhiên hơn rất nhiều là "go bankrupt / go viral", hoặc thiếu giới từ "to" trong "give rise to".',
    exercises: [
      ex('adv19-1', 'Supply-chain disruptions can _____ rise to sudden price spikes.', ['give', 'make', 'do', 'take'], 'give', '"Give rise to" = gây ra, làm nảy sinh (cụm học thuật rất hay dùng trong IELTS).'),
      ex('adv19-2', 'Several legacy retailers _____ bankrupt after failing to adapt to e-commerce.', ['went', 'made', 'did', 'gave'], 'went', '"Go bankrupt" = phá sản.'),
      ex('adv19-3', 'We must _____ top priority to user privacy in every feature release.', ['give', 'go', 'do', 'make'], 'give', '"Give priority to" = ưu tiên cho.'),
      ex('adv19-4', 'His thoughtful contributions certainly did not _____ unnoticed.', ['go', 'give', 'take', 'make'], 'go', '"Go unnoticed / unrewarded" = bị bỏ qua không ai để ý.'),
      ex('adv19-5', 'The speaker _____ a brief overview before inviting questions.', ['gave', 'went', 'did', 'took'], 'gave', '"Give an overview / a speech / a presentation".'),
    ],
    relatedVocabSlugs: ['business-english', 'daily-phrasal-verbs'],
    position: 219,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-20',
    code: 'GR-ADV-20',
    cefrLevel: 'C1',
    category: '1. Từ loại & Cụm từ',
    slug: 'adv-nominalization-verbs-to-nouns',
    titleEn: 'Nominalization: Transforming Verbs into Academic Noun Phrases',
    titleVi: 'Danh từ hóa Động từ (Nominalization) cho IELTS Writing Band 8+',
    formula: 'S + V (văn nói) → The + [Noun hóa từ V] + of + NP + [Động từ học thuật] (văn viết trang trọng)',
    explanationVi:
      'Nominalization biến hành động ("people consume more plastic") thành danh từ khái niệm ("the rising consumption of plastic"), giúp câu ngắn gọn, khách quan và liên kết ý chặt chẽ theo chuẩn học thuật.',
    examples: [
      {
        en: 'The rapid expansion of metro lines has transformed suburban commuting.',
        vi: 'Sự mở rộng nhanh chóng của các tuyến metro đã thay đổi hoàn toàn việc đi lại vùng ngoại ô.',
        highlight_phrase: 'The rapid expansion of metro lines',
      },
      {
        en: 'Strict enforcement of noise rules led to a noticeable reduction in complaints.',
        vi: 'Việc thực thi nghiêm ngặt quy định tiếng ồn dẫn đến sự sụt giảm rõ rệt số đơn khiếu nại.',
        highlight_phrase: 'Strict enforcement of noise rules led to a noticeable reduction',
      },
    ],
    commonMistakes:
      'Lạm dụng danh từ hóa quá mức khiến câu trở nên khô cứng rườm rà; chỉ nên dùng để tóm gọn ý cũ hoặc mở đầu câu luận điểm trang trọng.',
    exercises: [
      ex('adv20-1', 'Rewrite "Cities grew fast, which strained housing" using nominalization: "The rapid _____ of cities strained housing."', ['growth', 'growing', 'grew', 'grow'], 'growth', 'Danh từ hóa của "grow" là "growth".'),
      ex('adv20-2', 'The _____ of renewable grids requires sustained public-private investment.', ['implementation', 'implementing', 'implement', 'implemented'], 'implementation', '"The implementation of..." = việc triển khai thực hiện...'),
      ex('adv20-3', 'A sharp _____ in youth literacy followed the nationwide library initiative.', ['improvement', 'improve', 'improving', 'improved'], 'improvement', '"A sharp improvement in..." cô đọng hơn nhiều so với "improved sharply".'),
      ex('adv20-4', 'The gradual _____ of wetlands threatens migratory bird populations.', ['loss', 'lose', 'losing', 'lost'], 'loss', 'Danh từ hóa của "lose" -> "loss".'),
      ex('adv20-5', 'Timely _____ of equipment prevents costly factory shutdowns.', ['maintenance', 'maintain', 'maintaining', 'maintained'], 'maintenance', 'Danh từ hóa chuẩn của "maintain" là "maintenance" (chú ý chính tả -ten-!).'),
    ],
    relatedVocabSlugs: ['academic-vocabulary'],
    position: 220,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-21',
    code: 'GR-ADV-21',
    cefrLevel: 'C1',
    category: '1. Từ loại & Cụm từ',
    slug: 'adv-nominalization-adjectives-dense-np',
    titleEn: 'Adjective Nominalization & Complex Noun Phrases',
    titleVi: 'Danh từ hóa Tính từ & Cụm Danh từ Học thuật Cô đọng',
    formula: 'Adj (-able/-ive/-ent) → Noun (-ability/-ity/-ence) | Det + Modifiers + Head Noun + Post-modifier',
    explanationVi:
      'Chuyển tính từ thành danh từ trừu tượng ("affordable" -> "affordability", "transparent" -> "transparency", "scarce" -> "scarcity") cho phép bạn đóng gói cả một mệnh đề phức tạp thành một chủ ngữ gọn sắc.',
    examples: [
      {
        en: 'Housing affordability remains the foremost concern among young graduates.',
        vi: 'Khả năng chi trả nhà ở vẫn là mối bận tâm hàng đầu của sinh viên mới ra trường.',
        highlight_phrase: 'Housing affordability',
      },
      {
        en: 'Freshwater scarcity in arid basins demands smarter agricultural irrigation.',
        vi: 'Sự khan hiếm nước ngọt ở các lưu vực khô hạn đòi hỏi hệ thống tưới tiêu thông minh hơn.',
        highlight_phrase: 'Freshwater scarcity',
      },
    ],
    commonMistakes:
      'Sai hậu tố danh từ hóa (ví dụ viết "transparentness" thay vì "transparency", "scarceity" thay vì "scarcity").',
    exercises: [
      ex('adv21-1', 'Greater algorithmic _____ helps users trust automated recommendations.', ['transparency', 'transparentness', 'transparent', 'transparently'], 'transparency', 'Danh từ hóa của "transparent" là "transparency".'),
      ex('adv21-2', 'The _____ of skilled nurses has prompted hospitals to raise salaries.', ['scarcity', 'scarce', 'scarcely', 'scarceness'], 'scarcity', 'Danh từ học thuật của "scarce" là "scarcity".'),
      ex('adv21-3', 'Public transit _____ encourages commuters to leave cars at home.', ['reliability', 'reliable', 'reliableness', 'reliably'], 'reliability', 'Tính từ đuôi "-ble" danh từ hóa thành "-bility" -> "reliability".'),
      ex('adv21-4', 'Long-term economic _____ depends on diversifying export industries.', ['resilience', 'resilient', 'resiliently', 'resilientness'], 'resilience', 'Tính từ "-ent" thường chuyển sang danh từ "-ence" -> "resilience".'),
      ex('adv21-5', 'The _____ of the argument won over even skeptical committee members.', ['clarity', 'clearnessing', 'clear', 'clearly'], 'clarity', 'Danh từ học thuật của "clear" là "clarity".'),
    ],
    relatedVocabSlugs: ['academic-vocabulary'],
    position: 221,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-22',
    code: 'GR-ADV-22',
    cefrLevel: 'B2',
    category: '8. Nhấn mạnh, Đảo ngữ & Liên kết',
    slug: 'adv-ellipsis-auxiliaries-avoiding-repetition',
    titleEn: 'Verbal Ellipsis with Auxiliaries (Avoiding Clunky Repetition)',
    titleVi: 'Tỉnh lược Động từ bằng Trợ động từ (Ellipsis)',
    formula: 'S1 + Aux + V ..., and S2 + Aux (Ø) | So/Neither + Aux + S | S + wanted to (Ø)',
    explanationVi:
      'Ellipsis (tỉnh lược) giúp loại bỏ phần động từ đã xuất hiện ở vế trước và chỉ giữ lại trợ động từ ("do/did/have/can/would") hoặc tiểu từ "to" — đây là bí quyết giúp tiếng Anh nghe súc tích như người bản xứ.',
    examples: [
      {
        en: 'She promised to submit the slides by Friday, and she did.',
        vi: 'Cô ấy hứa sẽ nộp trang trình chiếu trước thứ Sáu, và cô ấy đã làm đúng như vậy.',
        highlight_phrase: 'and she did',
      },
      {
        en: 'He wanted to attend the keynote live, though he wasn’t able to.',
        vi: 'Anh ấy muốn dự bài phát biểu trực tiếp, dù anh ấy không thể.',
        highlight_phrase: 'wasn\'t able to',
      },
    ],
    commonMistakes:
      'Bỏ luôn chữ "to" sau "want/hope/be able" ("I didn\'t join although I wanted" -> thiếu "to"; chuẩn: "although I wanted to").',
    exercises: [
      ex('adv22-1', 'Linh has already mastered the B2 grammar set, and Minh _____ too.', ['has', 'is', 'does', 'did'], 'has', 'Lặp lại trợ động từ khớp thì Hiện tại hoàn thành ("has").'),
      ex('adv22-2', 'I didn’t finish the book last night, though I had really hoped _____.', ['to', 'so', 'it', 'that'], 'to', 'Tỉnh lược sau "hope/want/plan/try" giữ lại "to".'),
      ex('adv22-3', 'They can deliver the prototype on time, and I am confident they _____.', ['will', 'do', 'are', 'have'], 'will', 'Trợ động từ "will" tỉnh lược cho "will deliver the prototype on time".'),
      ex('adv22-4', 'Mark never skips his morning walk, and _____ does his sister.', ['neither', 'so', 'too', 'either'], 'neither', 'Đồng tình phủ định dùng đảo ngữ "neither + Aux + S".'),
      ex('adv22-5', 'If you haven’t backed up your notes yet, you really ought _____.', ['to', 'do', 'it', 'so'], 'to', 'Sau "ought" tỉnh lược giữ lại tiểu từ "to".'),
    ],
    relatedVocabSlugs: ['daily-phrasal-verbs'],
    position: 222,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-23',
    code: 'GR-ADV-23',
    cefrLevel: 'C1',
    category: '8. Nhấn mạnh, Đảo ngữ & Liên kết',
    slug: 'adv-substitution-one-do-so-so-not',
    titleEn: 'Nominal & Clausal Substitution: One/Ones, Do So, So/Not',
    titleVi: 'Thay thế Danh từ & Mệnh đề (One/Ones, Do so, If so / If not)',
    formula: 'one / ones (thay danh từ đếm được) | do so (thay cụm động từ hành động) | hope/think/if + so / not',
    explanationVi:
      'Substitution dùng các từ thay thế thông minh ("one/ones", "do so", "so/not") để giữ tính mạch lạc (Cohesion & Coherence — 25% điểm IELTS Writing) mà không lặp lại cụm từ dài dòng.',
    examples: [
      {
        en: 'Users who wish to reset their streak may do so from the Profile settings.',
        vi: 'Người dùng muốn đặt lại chuỗi học có thể thực hiện điều đó từ phần cài đặt Hồ sơ.',
        highlight_phrase: 'may do so',
      },
      {
        en: 'Will the new ferry route open in May? — Local officials believe so.',
        vi: 'Tuyến phà mới sẽ khai trương vào tháng Năm chứ? — Giới chức địa phương tin là vậy.',
        highlight_phrase: 'believe so',
      },
    ],
    commonMistakes:
      'Dùng "do it" thay cho hành động trừu tượng/định kỳ trong văn trang trọng ("If you wish to apply, please do so online" trang trọng và chuẩn hơn "do it"). Ngoài ra KHÔNG dùng "one" thay danh từ không đếm được.',
    exercises: [
      ex('adv23-1', 'Companies encouraged to cut emissions often lack the funding to _____.', ['do so', 'make so', 'do ones', 'so do'], 'do so', '"Do so" thay thế gọn gàng và trang trọng cho cả cụm động từ "cut emissions".'),
      ex('adv23-2', 'Did the policy reduce peak congestion? — Preliminary statistics suggest _____.', ['so', 'it', 'one', 'do so'], 'so', 'Sau "think, believe, hope, suggest, expect" dùng "so" thay cho mệnh đề khẳng định.'),
      ex('adv23-3', 'Those old headphones broke, so I bought wireless _____ with noise cancellation.', ['ones', 'one', 'so', 'do so'], 'ones', 'Thay thế danh từ đếm được số nhiều ("headphones") dùng "ones".'),
      ex('adv23-4', 'Are the slides finalized? — I am afraid _____; we still need Q4 numbers.', ['not', 'no', "don't", 'so not'], 'not', 'Sau "be afraid / hope / suspect" phủ định dùng "not" ("I am afraid not").'),
      ex('adv23-5', 'Does the room have natural light? If _____, it will be ideal for filming.', ['so', 'yes', 'do so', 'one'], 'so', 'Cụm điều kiện thay thế chuẩn: "If so," (= Nếu đúng như vậy) / "If not," (= Nếu không).'),
    ],
    relatedVocabSlugs: ['academic-vocabulary'],
    position: 223,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-24',
    code: 'GR-ADV-24',
    cefrLevel: 'C2',
    category: '8. Nhấn mạnh, Đảo ngữ & Liên kết',
    slug: 'adv-reduced-comparative-participial-ellipsis',
    titleEn: 'Reduced Adverbial & Comparative Ellipsis in Formal Prose',
    titleVi: 'Tỉnh lược Mệnh đề Trạng ngữ & So sánh Bậc C2 (When/If/Unless/Than + V3/Adj)',
    formula: 'When / While / Once / If / Unless + V-ing / V3 / Adj | Adj-er + than + (expected / previously thought)',
    explanationVi:
      'Ở cấp độ C2, tỉnh lược chủ ngữ + "be" sau liên từ trạng ngữ ("Once finalized", "If properly funded", "When left unchecked") và sau "than/as" ("faster than anticipated") tạo văn phong báo chí và học thuật cực kỳ sắc nét.',
    examples: [
      {
        en: 'Once finalized, the bilateral agreement will streamline customs clearance.',
        vi: 'Một khi được hoàn tất, hiệp định song phương sẽ đơn giản hóa thủ tục thông quan.',
        highlight_phrase: 'Once finalized,',
      },
      {
        en: 'Coastal temperatures rose twice as quickly as previously projected.',
        vi: 'Nhiệt độ ven biển tăng nhanh gấp đôi so với mức từng được dự báo trước đó.',
        highlight_phrase: 'as previously projected',
      },
    ],
    commonMistakes:
      'Mắc lỗi Dangling Modifier — tỉnh lược chủ ngữ nhưng chủ ngữ của mệnh đề chính lại KHÔNG khớp với hành động bị tỉnh lược ("Once finalized, the committee signed the contract" -> sai, hợp đồng mới là thứ được hoàn tất!).',
    exercises: [
      ex('adv24-1', 'When _____ in moderation, coffee can boost alertness without harming sleep.', ['consumed', 'consuming', 'consume', 'to consume'], 'consumed', 'Chủ ngữ chính "coffee" mang nghĩa bị động ("is consumed") -> tỉnh lược còn "consumed".'),
      ex('adv24-2', 'The renovation cost significantly less than initially _____.', ['estimated', 'estimating', 'estimate', 'to estimate'], 'estimated', 'Tỉnh lược so sánh bị động: "than (it was) initially estimated".'),
      ex('adv24-3', 'Unless _____ promptly, minor software bugs can snowball into outages.', ['addressed', 'addressing', 'address', 'be addressed'], 'addressed', '"Unless (they are) addressed promptly" -> dùng quá khứ phân từ V3.'),
      ex('adv24-4', 'Though _____ by budget limits, the clinic expanded its mobile care fleet.', ['constrained', 'constraining', 'constrain', 'was constrained'], 'constrained', '"Though (it was) constrained" giữ lại V3 sau liên từ nhượng bộ.'),
      ex('adv24-5', 'The sentence that cleanly avoids a dangling modifier error is: ___', ['If left unedited, the draft may confuse overseas readers.', 'If left unedited, overseas readers may be confused by the draft.', 'Once written carefully, the teacher praised the essay.', 'While walking to class, the rain soaked her backpack.'], 'If left unedited, the draft may confuse overseas readers.', '"The draft" chính là đối tượng bị "left unedited" nên chủ ngữ hai vế khớp nhau hoàn toàn.'),
    ],
    relatedVocabSlugs: ['academic-vocabulary'],
    position: 224,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
];

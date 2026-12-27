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

export const PARONYMS_AND_HEDGING_TOPICS: GrammarTopic[] = [
  {
    id: 'gr-adv-01',
    code: 'GR-ADV-01',
    cefrLevel: 'B2',
    category: '9. Dấu câu, Chính tả & Sắc thái',
    slug: 'adv-paronyms-affect-imply-principle',
    titleEn: 'Easily Confused Words & Paronyms: Core Academic Pairs',
    titleVi: 'Từ dễ nhầm & Paronyms học thuật (Affect/Effect, Imply/Infer, Principle/Principal)',
    formula: 'affect (v) vs effect (n) | imply (người nói) vs infer (người nghe) | principle (nguyên tắc) vs principal (chính/hiệu trưởng)',
    explanationVi:
      'Paronyms là các cặp từ giống nhau về gốc hoặc phát âm nhưng khác từ loại và sắc thái nghĩa. Nhầm lẫn các cặp này là lỗi mất điểm phổ biến nhất trong IELTS Writing & TOEIC Reading Part 5.',
    examples: [
      {
        en: 'Inflation directly affects household spending, producing a lasting effect on retail growth.',
        vi: 'Lạm phát tác động trực tiếp đến chi tiêu hộ gia đình, tạo ra hiệu ứng lâu dài lên tăng trưởng bán lẻ.',
        highlight_phrase: 'directly affects household spending',
      },
      {
        en: 'The report implied a slowdown, from which analysts inferred weaker demand.',
        vi: 'Bản báo cáo ngụ ý sự chững lại, từ đó giới phân tích suy ra nhu cầu yếu hơn.',
        highlight_phrase: 'implied a slowdown',
      },
    ],
    commonMistakes:
      'Viết "have a big affect on" (sai — phải là "effect") hoặc dùng "infer" khi chủ ngữ là tác giả/bài báo đang ngụ ý (phải dùng "imply").',
    exercises: [
      ex('adv01-1', 'Extended screen exposure can adversely _____ sleep quality.', ['affect', 'effect', 'effective', 'affected'], 'affect', 'Sau trợ động từ "can" cần động từ nguyên mẫu -> "affect".'),
      ex('adv01-2', 'What did the speaker _____ by mentioning budget cuts?', ['imply', 'infer', 'affect', 'cite'], 'imply', 'Người nói ám chỉ/ngụ ý dùng động từ "imply".'),
      ex('adv01-3', 'Transparency is a guiding _____ of ethical journalism.', ['principle', 'principal', 'principally', 'principals'], 'principle', 'Danh từ "nguyên tắc" là "principle" (kết thúc bằng -le như rule).'),
      ex('adv01-4', 'From the survey data, researchers could _____ a shift toward hybrid work.', ['infer', 'imply', 'effect', 'adapt'], 'infer', 'Người đọc/nhà nghiên cứu suy luận ra từ dữ liệu dùng "infer".'),
      ex('adv01-5', 'Tourism remains the _____ driver of employment on the island.', ['principal', 'principle', 'effect', 'imply'], 'principal', 'Tính từ mang nghĩa "chính, chủ yếu" là "principal".'),
    ],
    relatedVocabSlugs: ['business-english', 'academic-vocabulary'],
    position: 201,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-02',
    code: 'GR-ADV-02',
    cefrLevel: 'C1',
    category: '9. Dấu câu, Chính tả & Sắc thái',
    slug: 'adv-paronyms-discreet-elicit-disinterested',
    titleEn: 'High-Level Paronyms: Discreet/Discrete, Elicit/Illicit, Disinterested/Uninterested',
    titleVi: 'Cặp từ dễ nhầm cao cấp C1 (Discreet/Discrete, Elicit/Illicit, Disinterested)',
    formula: 'discreet (kín đáo) vs discrete (riêng biệt) | elicit (khơi gợi) vs illicit (phi pháp) | disinterested (vô tư) vs uninterested (thờ ơ)',
    explanationVi:
      'Ở bậc C1–C2, sự chính xác về từ vựng học thuật tạo nên sự khác biệt giữa band 7.0 và 8.5. Đặc biệt, "disinterested" KHÔNG có nghĩa là chán nản mà mang nghĩa công tâm, không thiên vị.',
    examples: [
      {
        en: 'A disinterested judge evaluates each discrete piece of evidence objectively.',
        vi: 'Một thẩm phán công tâm đánh giá khách quan từng bằng chứng riêng biệt.',
        highlight_phrase: 'disinterested judge evaluates each discrete',
      },
      {
        en: 'The facilitator asked open questions to elicit candid feedback from staff.',
        vi: 'Người điều phối đặt câu hỏi mở để khơi gợi phản hồi thẳng thắn từ nhân viên.',
        highlight_phrase: 'elicit candid feedback',
      },
    ],
    commonMistakes:
      'Nhầm "disinterested" thành "không hứng thú" (phải dùng "uninterested"), hoặc viết "discrete" khi muốn khen ai đó kín đáo, tế nhị ("discreet").',
    exercises: [
      ex('adv02-1', 'An arbitrator must remain completely _____ to ensure a fair verdict.', ['disinterested', 'uninterested', 'illicit', 'discrete'], 'disinterested', '"Disinterested" = vô tư, không vụ lợi, khách quan.'),
      ex('adv02-2', 'The curriculum is organized into six _____ skill modules.', ['discrete', 'discreet', 'elicit', 'illicit'], 'discrete', '"Discrete" (chữ t tách 2 chữ e) = riêng biệt, tách rời.'),
      ex('adv02-3', 'Authorities cracked down on the _____ trade of endangered wildlife.', ['illicit', 'elicit', 'discreet', 'uninterested'], 'illicit', '"Illicit" = bất hợp pháp, phi pháp.'),
      ex('adv02-4', 'Her skillful interview questions managed to _____ surprising insights.', ['elicit', 'illicit', 'discrete', 'disinterested'], 'elicit', '"Elicit" là động từ khơi gợi câu trả lời hoặc phản ứng.'),
      ex('adv02-5', 'Please make a _____ inquiry so as not to embarrass the candidate.', ['discreet', 'discrete', 'uninterested', 'illicit'], 'discreet', '"Discreet" = kín đáo, tế nhị, thận trọng.'),
    ],
    relatedVocabSlugs: ['academic-vocabulary'],
    position: 202,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-03',
    code: 'GR-ADV-03',
    cefrLevel: 'C1',
    category: '9. Dấu câu, Chính tả & Sắc thái',
    slug: 'adv-academic-hedging-claims',
    titleEn: 'Academic Hedging: Qualifying Claims Naturally',
    titleVi: 'Ngôn ngữ Rào đón Học thuật (Hedging: Tend to, Appear to, Suggest)',
    formula: 'S + tend to / appear to / seem to + V | Evidence suggests that... | It is plausible that...',
    explanationVi:
      'Trong văn viết học thuật và IELTS Writing Task 2, khẳng định tuyệt đối ("always", "proves 100%") dễ bị đánh giá thiếu khách quan. Hedging giúp làm mềm lập luận một cách khoa học và thuyết phục.',
    examples: [
      {
        en: 'Urban green corridors tend to lower summer street temperatures measurably.',
        vi: 'Các hành lang xanh đô thị có xu hướng hạ nhiệt độ đường phố mùa hè một cách đáng kể.',
        highlight_phrase: 'tend to lower',
      },
      {
        en: 'Recent studies suggest that spaced repetition substantially outperforms rote cramming.',
        vi: 'Các nghiên cứu gần đây gợi ý rằng lặp lại ngắt quãng vượt trội đáng kể so với học nhồi nhét.',
        highlight_phrase: 'suggest that',
      },
    ],
    commonMistakes:
      'Lạm dụng các từ tuyệt đối như "always", "everybody knows", "definitely proves" trong bài luận IELTS thay vì dùng động từ rào đón "suggest", "indicate", "tend to".',
    exercises: [
      ex('adv03-1', 'Early bilingual education _____ enhance cognitive flexibility over time.', ['tends to', 'always must', 'proves to', 'definitely'], 'tends to', '"Tend to + V" là cấu trúc rào đón chuẩn mực diễn đạt xu hướng phổ biến.'),
      ex('adv03-2', 'Preliminary data _____ that flexible hours reduce employee turnover.', ['suggests', 'proves absolutely', 'forces', 'guarantees 100%'], 'suggests', '"Preliminary data suggests that..." thể hiện sự thận trọng học thuật.'),
      ex('adv03-3', 'The new subsidy _____ to have stabilized rural clinic funding.', ['appears', 'is appearing', 'must', 'surely'], 'appears', '"Appear to have + V3" diễn đạt nhận định khách quan dựa trên dấu hiệu.'),
      ex('adv03-4', 'Select the sentence that applies academic hedging most effectively: ___', ['Higher sleep quality is often associated with better memory retention.', 'Sleeping more always makes every student get a 9.0.', 'Sleep definitely solves all study problems forever.', 'Everyone knows sleep is 100% the only factor.'], 'Higher sleep quality is often associated with better memory retention.', '"Is often associated with" tránh khẳng định nhân quả tuyệt đối.'),
      ex('adv03-5', 'It is _____ that remote collaboration tools will continue evolving rapidly.', ['plausible', 'impossible ever', '100% proven', 'commanded'], 'plausible', '"It is plausible that..." = có cơ sở hợp lý rằng...'),
    ],
    relatedVocabSlugs: ['academic-vocabulary'],
    position: 203,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-04',
    code: 'GR-ADV-04',
    cefrLevel: 'C1',
    category: '9. Dấu câu, Chính tả & Sắc thái',
    slug: 'adv-academic-boosting-emphasis',
    titleEn: 'Academic Boosting: Strengthening High-Confidence Arguments',
    titleVi: 'Ngôn ngữ Nhấn mạnh Lập luận (Boosting: Undeniably, Markedly, Compellingly)',
    formula: 'Undeniably / Clearly / Compellingly + Clause | S + demonstrates / underscores + that...',
    explanationVi:
      'Trái với Hedging (rào đón), Boosting được dùng khi bạn có bằng chứng vững chắc và muốn khẳng định trọng lượng của luận điểm chính một cách trang trọng, tránh dùng từ cảm tính như "very, super, really".',
    examples: [
      {
        en: 'Longitudinal trials clearly demonstrate that early intervention narrows literacy gaps.',
        vi: 'Các thử nghiệm dài hạn chứng minh rõ ràng rằng can thiệp sớm thu hẹp khoảng cách đọc viết.',
        highlight_phrase: 'clearly demonstrate',
      },
      {
        en: 'Public transit investment undeniably alleviates peak-hour congestion.',
        vi: 'Đầu tư giao thông công cộng không thể phủ nhận giúp giảm ùn tắc giờ cao điểm.',
        highlight_phrase: 'undeniably alleviates',
      },
    ],
    commonMistakes:
      'Dùng từ nhấn mạnh văn nói ("super important", "really big impact", "totally obvious") trong văn viết trang trọng thay vì "pivotal", "markedly", "undeniably".',
    exercises: [
      ex('adv04-1', 'The longitudinal survey _____ underscores the link between diet and vitality.', ['compellingly', 'super', 'kinda', 'totally'], 'compellingly', '"Compellingly underscores" là cặp boosting trang trọng bậc C1.'),
      ex('adv04-2', 'Solar panel costs have fallen _____ over the past decade.', ['markedly', 'very muchly', 'bigly', 'superly'], 'markedly', '"Fallen markedly" = giảm rõ rệt, chuẩn học thuật.'),
      ex('adv04-3', 'Clean water access is _____ a cornerstone of public health.', ['undeniably', 'maybe kind of', 'barely', 'doubtfully'], 'undeniably', '"Undeniably" khẳng định một sự thật hiển nhiên có tính thuyết phục cao.'),
      ex('adv04-4', 'The audit findings _____ the urgent need for tighter cybersecurity.', ['underscore', 'super show', 'really tell', 'just say'], 'underscore', '"Underscore" = nhấn mạnh tầm quan trọng của điều gì.'),
      ex('adv04-5', 'Replacing "very clear proof" with a C1 academic boosting phrase gives: ___', ['compelling evidence', 'super clear thing', 'really big proof', 'totally true fact'], 'compelling evidence', '"Compelling evidence" là collocation chuẩn học thuật.'),
    ],
    relatedVocabSlugs: ['academic-vocabulary'],
    position: 204,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-05',
    code: 'GR-ADV-05',
    cefrLevel: 'C1',
    category: '3. Động từ khuyết thiếu & Thức',
    slug: 'adv-modal-hedging-may-might-well',
    titleEn: 'Modal Hedging: May Well, Might Well & Could Arguably',
    titleVi: 'Rào đón bằng Động từ Khuyết thiếu (May well, Might well, Could arguably)',
    formula: 'S + may well / might well + V0 (rất có thể) | S + could arguably + V0 (có thể lập luận rằng)',
    explanationVi:
      'Thêm "well" sau "may/might" nâng xác suất từ 40% lên mức "rất có khả năng xảy ra" (strong possibility) nhưng vẫn giữ giọng điệu điềm tĩnh, khách quan thay vì áp đặt.',
    examples: [
      {
        en: 'Without grid upgrades, rapid electrification may well strain local power supplies.',
        vi: 'Nếu không nâng cấp lưới điện, điện khí hóa nhanh rất có thể sẽ gây áp lực lên nguồn điện địa phương.',
        highlight_phrase: 'may well strain',
      },
      {
        en: 'This policy could arguably become the blueprint for neighboring municipalities.',
        vi: 'Chính sách này có thể lập luận rằng sẽ trở thành hình mẫu cho các đô thị lân cận.',
        highlight_phrase: 'could arguably become',
      },
    ],
    commonMistakes:
      'Hiểu nhầm "may well" là trạng từ "làm tốt" (well = giỏi). Thực tế "may well + V0" nghĩa là "rất có thể sẽ làm gì".',
    exercises: [
      ex('adv05-1', 'Given current trends, hybrid working _____ remain permanent across tech firms.', ['may well', 'well may', 'must well', 'can good'], 'may well', 'Trật tự chuẩn là "may well + V0" (rất có thể).'),
      ex('adv05-2', 'Early prototypes _____ have underestimated battery degradation in cold climates.', ['might well', 'might good', 'well might', 'will well'], 'might well', '"Might well have + V3" suy đoán khả năng cao đã xảy ra trong quá khứ.'),
      ex('adv05-3', '"She may well accept the fellowship" most accurately means: ___', ['There is a strong chance she will accept it.', 'She accepted it very skillfully.', 'She is forced to accept it.', 'She refused it politely.'], 'There is a strong chance she will accept it.', '"May well" biểu thị xác suất cao xảy ra.'),
      ex('adv05-4', 'Automated diagnostics _____ represent the decade’s biggest leap in healthcare.', ['could arguably', 'arguably could to', 'must arguably to', 'can wellly'], 'could arguably', '"Could arguably + V0" = có cơ sở để lập luận rằng...'),
      ex('adv05-5', 'They _____ reconsider the merger once quarterly figures are audited.', ['might well', 'must good', 'should well to', 'may very'], 'might well', '"Might well + V0" diễn đạt khả năng đáng kể một cách tinh tế.'),
    ],
    relatedVocabSlugs: ['business-english'],
    position: 205,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-06',
    code: 'GR-ADV-06',
    cefrLevel: 'C1',
    category: '3. Động từ khuyết thiếu & Thức',
    slug: 'adv-epistemic-distance-softening',
    titleEn: 'Epistemic Distance: Would Appear To, Presumably & Seemingly',
    titleVi: 'Khoảng cách Nhận thức & Giảm nhẹ Phê bình (Would appear to, Presumably)',
    formula: 'S + would appear / seem + to V | Presumably, Clause | S + is/are likely to + V',
    explanationVi:
      'Trong phản biện chuyên nghiệp và ngoại giao, dùng "would appear to" hoặc "would seem to" tạo độ lùi lịch sự khi nhận xét thiếu sót của người khác hoặc đưa ra giả thuyết thận trọng.',
    examples: [
      {
        en: 'The initial draft would appear to overlook two regulatory constraints.',
        vi: 'Bản thảo ban đầu dường như đang bỏ sót hai ràng buộc pháp lý.',
        highlight_phrase: 'would appear to overlook',
      },
      {
        en: 'Presumably, the revised budget already accounts for seasonal shipping hikes.',
        vi: 'Có lẽ ngân sách sửa đổi đã tính đến mức tăng phí vận chuyển theo mùa.',
        highlight_phrase: 'Presumably,',
      },
    ],
    commonMistakes:
      'Chia "would appears" (sai — sau "would" động từ phải ở nguyên thể "appear/seem").',
    exercises: [
      ex('adv06-1', 'There _____ be a slight discrepancy between the two invoices.', ['would appear to', 'would appears to', 'appears would', 'would appearing to'], 'would appear to', 'Sau "would" dùng nguyên thể "appear" + "to V".'),
      ex('adv06-2', '_____, the seminar has been moved to Hall B due to high attendance.', ['Presumably', 'Presume', 'Presuming that', 'Presumed'], 'Presumably', 'Trạng từ câu "Presumably," = nhiều khả năng là / có lẽ là.'),
      ex('adv06-3', 'The committee _____ have reached a tentative consensus overnight.', ['would seem to', 'would seems to', 'seem would to', 'is seeming to'], 'would seem to', '"Would seem to have + V3" rào đón lịch sự về sự việc vừa hoàn tất.'),
      ex('adv06-4', 'Writers choose "It would seem that..." instead of "You are wrong" primarily ___', ['To maintain diplomatic, objective academic tone', 'To express past habits', 'To give a strict command', 'To ask a direct question'], 'To maintain diplomatic, objective academic tone', '"Would seem/appear" tạo sắc thái khách quan, lịch thiệp.'),
      ex('adv06-5', 'Consumer confidence is _____ to rebound once interest rates stabilize.', ['likely', 'like', 'liking', 'presumably'], 'likely', 'Cấu trúc "be likely to + V0" diễn tả khả năng cao.'),
    ],
    relatedVocabSlugs: ['business-english'],
    position: 206,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-07',
    code: 'GR-ADV-07',
    cefrLevel: 'C1',
    category: '9. Dấu câu, Chính tả & Sắc thái',
    slug: 'adv-reporting-verbs-stance',
    titleEn: 'Stance & Reporting Verbs: Contend, Corroborate, Refute',
    titleVi: 'Động từ Tường thuật Bày tỏ Quan điểm (Contend, Corroborate, Refute)',
    formula: 'Author + contends / posits / corroborates / refutes + (that) Clause / NP',
    explanationVi:
      'Thay vì lặp đi lặp lại "say" hoặc "think", các động từ tường thuật chuyên sâu cho người đọc biết ngay lập tức lập trường của bạn: trung lập (posit/contend), đồng tình (corroborate), hay bác bỏ (refute).',
    examples: [
      {
        en: 'Several economists contend that targeted vocational training yields higher returns.',
        vi: 'Nhiều nhà kinh tế lập luận rằng đào tạo nghề đúng trọng tâm mang lại hiệu quả cao hơn.',
        highlight_phrase: 'contend that',
      },
      {
        en: 'Satellite measurements corroborated the coastal erosion model.',
        vi: 'Các phép đo vệ tinh đã củng cố chứng thực cho mô hình xói mòn bờ biển.',
        highlight_phrase: 'corroborated',
      },
    ],
    commonMistakes:
      'Dùng "refute" với nghĩa "từ chối lời mời" (phải dùng "refuse/decline"). "Refute" nghĩa là chứng minh một lập luận là sai bằng dẫn chứng.',
    exercises: [
      ex('adv07-1', 'Independent lab tests _____ the startup’s efficiency claims.', ['corroborated', 'refused', 'implied', 'stifled'], 'corroborated', '"Corroborate" = củng cố, xác nhận bằng thêm bằng chứng.'),
      ex('adv07-2', 'Critics _____ that widening highways merely induces additional traffic.', ['contend', 'corroborate to', 'refute that to', 'say about'], 'contend', '"Contend that + Clause" = lập luận, cho rằng.'),
      ex('adv07-3', 'New fossil evidence decisively _____ the earlier migration timeline.', ['refuted', 'declined', 'persuaded', 'adapted'], 'refuted', '"Refute" = bác bỏ một giả thuyết bằng chứng cứ xác đáng.'),
      ex('adv07-4', 'The paper _____ a direct link between walkability and retail revenue.', ['posits', 'refuses', 'compliments', 'borrows'], 'posits', '"Posit" = đặt ra giả định/luận điểm làm cơ sở phân tích.'),
      ex('adv07-5', 'The reporting verb ___ signals that the writer agrees the claim is supported by evidence.', ['corroborates', 'refutes', 'alleges', 'questions'], 'corroborates', '"Corroborates" thể hiện sự ủng hộ bằng bằng chứng độc lập.'),
    ],
    relatedVocabSlugs: ['academic-vocabulary'],
    position: 207,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'gr-adv-08',
    code: 'GR-ADV-08',
    cefrLevel: 'B2',
    category: '9. Dấu câu, Chính tả & Sắc thái',
    slug: 'adv-degree-adverbs-precision',
    titleEn: 'Precision Degree Adverbs: Marginally, Substantially, Virtually',
    titleVi: 'Trạng từ Mức độ Chính xác (Marginally, Substantially, Virtually)',
    formula: 'marginally (nhẹ/không đáng kể) | substantially (đáng kể) | virtually (hầu như hoàn toàn)',
    explanationVi:
      'Trong IELTS Writing Task 1 (mô tả biểu đồ) và báo cáo kinh doanh, chọn đúng trạng từ mức độ giúp diễn đạt chính xác tỷ lệ thay đổi mà không phải lặp từ "a lot / a little".',
    examples: [
      {
        en: 'Operating costs rose only marginally while annual revenue grew substantially.',
        vi: 'Chi phí vận hành chỉ tăng nhẹ trong khi doanh thu năm tăng trưởng đáng kể.',
        highlight_phrase: 'rose only marginally while annual revenue grew substantially',
      },
      {
        en: 'Paper boarding passes have become virtually obsolete at major hubs.',
        vi: 'Thẻ lên máy bay bằng giấy đã trở nên hầu như lỗi thời tại các sân bay lớn.',
        highlight_phrase: 'virtually obsolete',
      },
    ],
    commonMistakes:
      'Dùng "very" trước các tính từ cực độ như "impossible, identical, obsolete" (sai — phải dùng "virtually" hoặc "nearly").',
    exercises: [
      ex('adv08-1', 'Export volumes edged up only _____ from 12.1% to 12.4%.', ['marginally', 'substantially', 'dramatically', 'virtually'], 'marginally', 'Tăng 0.3% là mức tăng rất nhẹ -> "marginally".'),
      ex('adv08-2', 'The two architectural blueprints are _____ identical.', ['virtually', 'very', 'marginally', 'sharply'], 'virtually', 'Trước tính từ tuyệt đối "identical", dùng "virtually" (gần như hoàn toàn).'),
      ex('adv08-3', 'Battery energy density improved _____ after the 2020 breakthrough.', ['substantially', 'virtually', 'barely', 'scarcely'], 'substantially', '"Improved substantially" = cải thiện đáng kể.'),
      ex('adv08-4', 'Online bookings were _____ nonexistent in that rural district ten years ago.', ['virtually', 'very', 'sharply', 'deeply'], 'virtually', '"Virtually nonexistent" là collocation chuẩn bậc B2–C1.'),
      ex('adv08-5', 'Training budgets were cut _____ by nearly half during the downturn.', ['sharply', 'marginally', 'virtually', 'slightly'], 'sharply', 'Cắt giảm gần một nửa dùng "sharply / substantially".'),
    ],
    relatedVocabSlugs: ['business-english', 'academic-vocabulary'],
    position: 208,
    isPublic: true,
    createdAt: '2026-12-01T00:00:00Z',
  },
];

-- ============================================================================
-- 0003_more_vocabulary.sql
-- Seed 5 high-value English vocabulary decks (120 cards total) matching
-- 100% of public.decks and public.cards schema in 0001_initial_schema.sql.
--
-- Decks included:
--   1. Business English (Office & Email, B1/B2)         - 25 cards
--   2. IELTS Academic Vocabulary (B2/C1)                - 25 cards
--   3. Daily Phrasal Verbs (A2/B1)                      - 25 cards
--   4. Travel & Hospitality (Airport & Tourism, A1/A2)  - 20 cards
--   5. TOEIC Business (Finance & Contracts, B1/B2)      - 25 cards
--
-- Idempotent: safe to re-run in Supabase SQL Editor without duplicating cards.
-- ============================================================================

-- Safety check in case an older migration was run before synonyms existed
ALTER TABLE public.cards
  ADD COLUMN IF NOT EXISTS synonyms text[] NOT NULL DEFAULT '{}';

-- ----------------------------------------------------------------------------
-- DECK 1: Giao tiếp công sở & Email (Business English - B1/B2) — 25 cards
-- ----------------------------------------------------------------------------
WITH target_deck AS (
  INSERT INTO public.decks (
    slug,
    title,
    description,
    goal,
    topic,
    cefr_level,
    exam_tag,
    is_public
  )
  VALUES (
    'business-english-office-email',
    'Giao tiếp công sở & Email chuyên nghiệp (B1–B2)',
    '25 từ và cụm từ thực chiến dùng hàng ngày trong email, cuộc họp và phối hợp đội nhóm.',
    'vocabulary',
    'Business English',
    'B2',
    'TOEIC',
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    goal = EXCLUDED.goal,
    topic = EXCLUDED.topic,
    cefr_level = EXCLUDED.cefr_level,
    exam_tag = EXCLUDED.exam_tag
  RETURNING id
)
INSERT INTO public.cards (
  deck_id,
  front_text,
  back_text,
  part_of_speech,
  ipa,
  example_sentence,
  example_translation,
  synonyms,
  usage_note,
  position
)
SELECT
  d.id,
  v.front_text,
  v.back_text,
  v.part_of_speech,
  v.ipa,
  v.example_sentence,
  v.example_translation,
  v.synonyms,
  v.usage_note,
  v.position
FROM target_deck d
CROSS JOIN (
  VALUES
    (
      'follow up',
      'theo dõi tiếp, nhắc lại hoặc hỏi cập nhật sau cuộc họp/email',
      'phrasal_verb',
      '/ˈfɑː.loʊ ʌp/',
      'I am writing to follow up on the proposal I sent last Tuesday.',
      'Tôi viết email này để hỏi thăm tiến độ về bản đề xuất tôi đã gửi thứ Ba tuần trước.',
      ARRAY['check in', 'circle back', 'pursue']::text[],
      'Thường đi với giới từ "on" hoặc "with": follow up on + vấn đề / follow up with + người.',
      1
    ),
    (
      'attach',
      'đính kèm (tệp tin trong email)',
      'verb',
      '/əˈtætʃ/',
      'Please find the updated quarterly report attached to this email.',
      'Vui lòng xem báo cáo quý đã cập nhật được đính kèm trong email này.',
      ARRAY['enclose', 'include', 'append']::text[],
      'Mẫu câu email kinh điển: "Please find [file] attached" hoặc "I have attached [file]".',
      2
    ),
    (
      'circle back',
      'quay lại trao đổi sau về một vấn đề đang bỏ ngỏ',
      'phrasal_verb',
      '/ˈsɝː.kəl bæk/',
      'Let''s circle back to the budget discussion once we have the final figures.',
      'Chúng ta hãy quay lại thảo luận về ngân sách sau khi có số liệu cuối cùng nhé.',
      ARRAY['revisit', 'follow up', 'return to']::text[],
      'Rất phổ biến trong văn hóa họp công sở (corporate English).',
      3
    ),
    (
      'agenda',
      'chương trình nghị sự, danh sách nội dung cuộc họp',
      'noun',
      '/əˈdʒen.də/',
      'Could you share the meeting agenda with all attendees beforehand?',
      'Bạn có thể gửi trước chương trình cuộc họp cho tất cả người tham dự được không?',
      ARRAY['schedule', 'itinerary', 'plan']::text[],
      'Collocation: on the agenda (nằm trong danh mục thảo luận), set the agenda.',
      4
    ),
    (
      'delegate',
      'ủy thác, giao phó nhiệm vụ cho cấp dưới hoặc đồng nghiệp',
      'verb',
      '/ˈdel.ə.ɡeɪt/',
      'A good manager knows how to delegate routine tasks effectively.',
      'Một người quản lý giỏi biết cách giao phó các công việc thường ngày một cách hiệu quả.',
      ARRAY['assign', 'entrust', 'hand over']::text[],
      'Cấu trúc: delegate + task + to + someone.',
      5
    ),
    (
      'priority',
      'việc ưu tiên hàng đầu',
      'noun',
      '/praɪˈɔːr.ə.t̬i/',
      'Fixing the checkout bug is our top priority this sprint.',
      'Sửa lỗi thanh toán là ưu tiên hàng đầu của chúng tôi trong sprint này.',
      ARRAY['precedence', 'prime concern', 'urgency']::text[],
      'Collocation: top priority, high priority, give priority to something.',
      6
    ),
    (
      'reschedule',
      'dời lịch, sắp xếp lại thời gian họp/hẹn',
      'verb',
      '/ˌriːˈskedʒ.uːl/',
      'Due to an unexpected flight delay, we need to reschedule tomorrow''s call.',
      'Do chuyến bay bị hoãn ngoài dự kiến, chúng tôi cần dời lịch cuộc gọi ngày mai.',
      ARRAY['postpone', 'rearrange', 'push back']::text[],
      'Tránh nhầm với "cancel" (hủy bỏ hoàn toàn).',
      7
    ),
    (
      'stakeholder',
      'bên liên quan (khách hàng, sếp, đối tác, nhóm chịu ảnh hưởng)',
      'noun',
      '/ˈsteɪkˌhoʊl.dɚ/',
      'We must align all key stakeholders before launching the new feature.',
      'Chúng ta phải thống nhất với tất cả các bên liên quan chủ chốt trước khi ra mắt tính năng mới.',
      ARRAY['partner', 'interested party', 'shareholder']::text[],
      'Phân biệt với "shareholder" (cổ đông nắm cổ phần).',
      8
    ),
    (
      'touch base',
      'liên hệ nhanh để cập nhật tình hình',
      'phrase',
      '/tʌtʃ beɪs/',
      'I just wanted to touch base and see how the client presentation is coming along.',
      'Tôi chỉ muốn trao đổi nhanh xem bài thuyết trình cho khách hàng tiến triển tới đâu rồi.',
      ARRAY['check in', 'catch up', 'connect']::text[],
      'Dùng trong ngữ cảnh thân thiện, bán trang trọng giữa đồng nghiệp.',
      9
    ),
    (
      'on the same page',
      'cùng chung cách hiểu, đồng thuận với nhau',
      'phrase',
      '/ɑːn ðə seɪm peɪdʒ/',
      'Let''s do a quick recap to make sure everyone is on the same page.',
      'Hãy tóm tắt nhanh để đảm bảo mọi người đều hiểu thống nhất như nhau.',
      ARRAY['aligned', 'in agreement', 'on board']::text[],
      'Cấu trúc phổ biến: be on the same page / get everyone on the same page.',
      10
    ),
    (
      'deadline',
      'hạn chót phải hoàn thành công việc',
      'noun',
      '/ˈded.laɪn/',
      'We are working overtime to meet Friday''s submission deadline.',
      'Chúng tôi đang làm thêm giờ để kịp hạn nộp bài vào thứ Sáu.',
      ARRAY['due date', 'cutoff', 'time limit']::text[],
      'Collocation chuẩn: meet a deadline (kịp hạn), miss a deadline (trễ hạn), extend a deadline.',
      11
    ),
    (
      'collaborate',
      'hợp tác, phối hợp làm việc chung',
      'verb',
      '/kəˈlæb.ə.reɪt/',
      'Our design and engineering teams collaborate closely on every release.',
      'Đội ngũ thiết kế và kỹ thuật của chúng tôi phối hợp chặt chẽ trong mỗi đợt phát hành.',
      ARRAY['cooperate', 'team up', 'partner']::text[],
      'Đi với giới từ: collaborate with + ai, collaborate on + dự án.',
      12
    ),
    (
      'streamline',
      'tinh gọn, tối ưu hóa quy trình để làm việc nhanh hơn',
      'verb',
      '/ˈstriːm.laɪn/',
      'Automating invoices helped us streamline our monthly accounting workflow.',
      'Tự động hóa hóa đơn đã giúp chúng tôi tinh gọn quy trình kế toán hàng tháng.',
      ARRAY['simplify', 'optimize', 'rationalize']::text[],
      'Rất hay dùng trong CV, báo cáo vận hành và đề xuất cải tiến.',
      13
    ),
    (
      'clarify',
      'làm rõ thông tin, giải thích cho hết hiểu nhầm',
      'verb',
      '/ˈkler.ə.faɪ/',
      'Could you clarify what you meant by "Phase 2 deliverables" in your note?',
      'Bạn có thể làm rõ ý của bạn về "các hạng mục Giai đoạn 2" trong ghi chú được không?',
      ARRAY['explain', 'elaborate on', 'clear up']::text[],
      'Câu hỏi lịch sự khi họp: "Just to clarify, do you mean...?"',
      14
    ),
    (
      'keep someone posted',
      'liên tục cập nhật thông tin mới nhất cho ai đó',
      'phrase',
      '/kiːp ˈsʌm.wʌn ˈpoʊ.stɪd/',
      'Thanks for looking into this issue—please keep me posted on any progress.',
      'Cảm ơn bạn đã kiểm tra vấn đề này — vui lòng cập nhật cho tôi ngay khi có tiến triển nhé.',
      ARRAY['update', 'keep informed', 'notify']::text[],
      'Thường dùng ở cuối email: "I will keep you posted."',
      15
    ),
    (
      'minutes',
      'biên bản ghi chép nội dung cuộc họp',
      'noun',
      '/ˈmɪn.ɪts/',
      'Sarah will take the minutes during today''s board meeting.',
      'Sarah sẽ ghi chép biên bản trong cuộc họp ban giám đốc hôm nay.',
      ARRAY['meeting notes', 'record', 'summary']::text[],
      'Luôn ở dạng số nhiều ("minutes") khi mang nghĩa biên bản cuộc họp.',
      16
    ),
    (
      'feasible',
      'khả thi, có thể thực hiện được',
      'adjective',
      '/ˈfiː.zə.bəl/',
      'Launching in three new markets simultaneously is not financially feasible.',
      'Ra mắt đồng thời ở ba thị trường mới là điều không khả thi về mặt tài chính.',
      ARRAY['viable', 'practical', 'achievable']::text[],
      'Danh từ tương ứng: feasibility (tính khả thi), feasibility study.',
      17
    ),
    (
      'feedback',
      'phản hồi, nhận xét góp ý',
      'noun',
      '/ˈfiːd.bæk/',
      'We would appreciate your constructive feedback on the draft brochure.',
      'Chúng tôi rất trân trọng những góp ý mang tính xây dựng của bạn về bản nháp tài liệu.',
      ARRAY['comment', 'review', 'input']::text[],
      'Danh từ không đếm được: không thêm "s", dùng "some feedback" hoặc "a piece of feedback".',
      18
    ),
    (
      'approve',
      'phê duyệt, chấp thuận chính thức',
      'verb',
      '/əˈpruːv/',
      'The finance director has approved our travel expense request.',
      'Giám đốc tài chính đã phê duyệt yêu cầu chi phí công tác của chúng ta.',
      ARRAY['authorize', 'endorse', 'greenlight']::text[],
      'Chú ý: "approve something" (phê duyệt thứ gì), còn "approve of" (tán thành quan điểm).',
      19
    ),
    (
      'confidential',
      'bảo mật, tuyệt mật (chỉ người có thẩm quyền mới được xem)',
      'adjective',
      '/ˌkɑːn.fəˈden.ʃəl/',
      'All salary records are strictly confidential and stored on encrypted servers.',
      'Mọi hồ sơ lương đều được bảo mật tuyệt đối và lưu trên máy chủ mã hóa.',
      ARRAY['private', 'classified', 'restricted']::text[],
      'Thường xuất hiện ở chữ ký email doanh nghiệp (Confidentiality Notice).',
      20
    ),
    (
      'in charge of',
      'chịu trách nhiệm phụ trách việc gì',
      'phrase',
      '/ɪn tʃɑːrdʒ ʌv/',
      'Who is in charge of coordinating the booth at the trade show?',
      'Ai là người phụ trách điều phối gian hàng tại hội chợ thương mại vậy?',
      ARRAY['responsible for', 'leading', 'overseeing']::text[],
      'Sau "of" dùng danh từ hoặc V-ing.',
      21
    ),
    (
      'bottleneck',
      'điểm nghẽn cổ chai (khâu làm chậm cả quy trình)',
      'noun',
      '/ˈbɑː.t̬əl.nek/',
      'Manual code reviews have become a major bottleneck in our deployment pipeline.',
      'Việc rà soát mã nguồn thủ công đã trở thành điểm nghẽn lớn trong quy trình triển khai.',
      ARRAY['obstacle', 'snag', 'impediment']::text[],
      'Hay dùng khi phân tích hiệu suất vận hành (resolve/eliminate a bottleneck).',
      22
    ),
    (
      'confirm receipt',
      'xác nhận đã nhận được (email, tài liệu, hàng hóa)',
      'collocation',
      '/kənˈfɝːm rɪˈsiːt/',
      'Could you please confirm receipt of the signed NDA by replying to this message?',
      'Vui lòng xác nhận bạn đã nhận được bản thỏa thuận bảo mật đã ký bằng cách trả lời email này.',
      ARRAY['acknowledge receipt', 'verify delivery']::text[],
      'Rất lịch sự và chuẩn mực khi gửi hợp đồng hoặc chứng từ quan trọng.',
      23
    ),
    (
      'out of office',
      'vắng mặt tại văn phòng / đang nghỉ phép (viết tắt OOO)',
      'phrase',
      '/aʊt ʌv ˈɑː.fɪs/',
      'I will be out of office from June 10 to June 14 with limited email access.',
      'Tôi sẽ vắng mặt tại văn phòng từ ngày 10/6 đến 14/6 và hạn chế truy cập email.',
      ARRAY['away', 'on leave', 'unavailable']::text[],
      'Thường dùng để cài email trả lời tự động (Out-of-Office Auto-Reply).',
      24
    ),
    (
      'leverage',
      'tận dụng tối đa (nguồn lực, lợi thế, công cụ sẵn có)',
      'verb',
      '/ˈlev.ɚ.ɪdʒ/',
      'We can leverage existing customer data to personalize our email campaigns.',
      'Chúng ta có thể tận dụng dữ liệu khách hàng hiện có để cá nhân hóa các chiến dịch email.',
      ARRAY['utilize', 'capitalize on', 'harness']::text[],
      'Động từ rất phổ biến trong chiến lược kinh doanh và thuyết trình B2+.',
      25
    )
) AS v(
  front_text,
  back_text,
  part_of_speech,
  ipa,
  example_sentence,
  example_translation,
  synonyms,
  usage_note,
  position
)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.cards c
  WHERE c.deck_id = d.id
    AND lower(trim(c.front_text)) = lower(trim(v.front_text))
);

-- ----------------------------------------------------------------------------
-- DECK 2: Từ vựng học thuật IELTS (Academic Vocabulary - B2/C1) — 25 cards
-- ----------------------------------------------------------------------------
WITH target_deck AS (
  INSERT INTO public.decks (
    slug,
    title,
    description,
    goal,
    topic,
    cefr_level,
    exam_tag,
    is_public
  )
  VALUES (
    'ielts-academic-vocabulary-mastery',
    'Từ vựng học thuật IELTS Band 7.0–8.5 (B2–C1)',
    '25 từ học thuật đắt giá giúp nâng điểm Lexical Resource trong IELTS Writing Task 2 & Academic Reading.',
    'exam_prep',
    'Academic Vocabulary',
    'C1',
    'IELTS',
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    goal = EXCLUDED.goal,
    topic = EXCLUDED.topic,
    cefr_level = EXCLUDED.cefr_level,
    exam_tag = EXCLUDED.exam_tag
  RETURNING id
)
INSERT INTO public.cards (
  deck_id,
  front_text,
  back_text,
  part_of_speech,
  ipa,
  example_sentence,
  example_translation,
  synonyms,
  usage_note,
  position
)
SELECT
  d.id,
  v.front_text,
  v.back_text,
  v.part_of_speech,
  v.ipa,
  v.example_sentence,
  v.example_translation,
  v.synonyms,
  v.usage_note,
  v.position
FROM target_deck d
CROSS JOIN (
  VALUES
    (
      'exacerbate',
      'làm trầm trọng thêm (tình huống xấu, vấn đề)',
      'verb',
      '/ɪɡˈzæs.ɚ.beɪt/',
      'Unregulated urban sprawl can exacerbate traffic congestion and housing shortages.',
      'Sự mở rộng đô thị thiếu kiểm soát có thể làm trầm trọng thêm tắc nghẽn giao thông và thiếu nhà ở.',
      ARRAY['worsen', 'aggravate', 'intensify']::text[],
      'Từ "vàng" thay thế cho "make worse" trong IELTS Writing Task 2.',
      1
    ),
    (
      'alleviate',
      'làm dịu bớt, giảm bớt (khó khăn, nỗi đau, gánh nặng)',
      'verb',
      '/əˈliː.vi.eɪt/',
      'Subsidizing public transit is a proven way to alleviate commuter stress.',
      'Trợ giá giao thông công cộng là cách hiệu quả để giảm bớt căng thẳng cho người đi làm.',
      ARRAY['mitigate', 'ease', 'relieve']::text[],
      'Collocation: alleviate poverty / suffering / congestion.',
      2
    ),
    (
      'detrimental',
      'có hại, gây tổn hại nghiêm trọng',
      'adjective',
      '/ˌdet.rəˈmen.t̬əl/',
      'Prolonged exposure to loud noise has a detrimental effect on hearing.',
      'Tiếp xúc kéo dài với tiếng ồn lớn gây tác động có hại đến thính giác.',
      ARRAY['harmful', 'damaging', 'adverse']::text[],
      'Đi với giới từ "to": be detrimental to health / the environment.',
      3
    ),
    (
      'proliferate',
      'gia tăng nhanh chóng về số lượng, sinh sôi nảy nở',
      'verb',
      '/prəˈlɪf.ə.reɪt/',
      'Short-form video platforms have proliferated rapidly over the past decade.',
      'Các nền tảng video ngắn đã phát triển bùng nổ nhanh chóng trong thập kỷ qua.',
      ARRAY['multiply', 'mushroom', 'expand rapidly']::text[],
      'Thường dùng làm nội động từ (không cần tân ngữ theo sau).',
      4
    ),
    (
      'disparity',
      'sự chênh lệch, bất bình đẳng rõ rệt',
      'noun',
      '/dɪˈsper.ə.t̬i/',
      'There remains a stark disparity between rural and urban healthcare access.',
      'Vẫn tồn tại sự chênh lệch rõ rệt trong việc tiếp cận y tế giữa nông thôn và thành thị.',
      ARRAY['inequality', 'gap', 'imbalance']::text[],
      'Collocation: economic disparity, widen/bridge the disparity.',
      5
    ),
    (
      'indispensable',
      'không thể thiếu được, tối cần thiết',
      'adjective',
      '/ˌɪn.dɪˈspen.sə.bəl/',
      'Critical thinking has become an indispensable skill in the era of misinformation.',
      'Tư duy phản biện đã trở thành kỹ năng không thể thiếu trong kỷ nguyên tin giả.',
      ARRAY['essential', 'vital', 'crucial']::text[],
      'Thay thế đẳng cấp C1 cho "very important".',
      6
    ),
    (
      'foster',
      'nuôi dưỡng, thúc đẩy sự phát triển (tư duy, hợp tác, đổi mới)',
      'verb',
      '/ˈfɑː.stɚ/',
      'Collaborative classrooms foster creativity and mutual respect among students.',
      'Lớp học đề cao tính hợp tác giúp nuôi dưỡng sự sáng tạo và tôn trọng lẫn nhau giữa học sinh.',
      ARRAY['cultivate', 'encourage', 'nurture']::text[],
      'Collocation: foster innovation / cooperation / a sense of belonging.',
      7
    ),
    (
      'repercussion',
      'hậu quả gián tiếp, hệ lụy kéo dài sau một quyết định',
      'noun',
      '/ˌriː.pɚˈkʌʃ.ən/',
      'Cutting research funding today could have severe economic repercussions tomorrow.',
      'Cắt giảm ngân sách nghiên cứu hôm nay có thể gây ra những hệ lụy kinh tế nghiêm trọng về sau.',
      ARRAY['consequence', 'ramification', 'aftermath']::text[],
      'Thường dùng ở dạng số nhiều "repercussions".',
      8
    ),
    (
      'scrutinize',
      'xem xét kỹ lưỡng, soi xét cẩn trọng từng chi tiết',
      'verb',
      '/ˈskruː.t̬ən.aɪz/',
      'Consumers increasingly scrutinize corporate claims about sustainability.',
      'Người tiêu dùng ngày càng xem xét kỹ lưỡng các tuyên bố của doanh nghiệp về tính bền vững.',
      ARRAY['examine', 'inspect', 'investigate']::text[],
      'Danh từ tương ứng: scrutiny (under close scrutiny).',
      9
    ),
    (
      'pragmatic',
      'thực tế, thực dụng dựa trên hiệu quả thực tiễn',
      'adjective',
      '/præɡˈmæt̬.ɪk/',
      'Policymakers need a pragmatic approach rather than purely idealistic promises.',
      'Các nhà hoạch định chính sách cần cách tiếp cận thực tế thay vì những lời hứa thuần túy lý tưởng.',
      ARRAY['practical', 'realistic', 'sensible']::text[],
      'Trái nghĩa: idealistic, impractical.',
      10
    ),
    (
      'deteriorate',
      'suy thoái, trở nên tồi tệ hơn theo thời gian',
      'verb',
      '/dɪˈtɪr.i.ə.reɪt/',
      'Air quality tends to deteriorate sharply during winter months.',
      'Chất lượng không khí có xu hướng xấu đi rõ rệt vào những tháng mùa đông.',
      ARRAY['decline', 'worsen', 'degrade']::text[],
      'Hay dùng trong IELTS Writing Task 1 & 2 khi mô tả xu hướng đi xuống.',
      11
    ),
    (
      'corroborate',
      'củng cố thêm, xác thực (bằng chứng, lập luận)',
      'verb',
      '/kəˈrɑː.bə.reɪt/',
      'Recent archaeological findings corroborate the theory of early maritime trade.',
      'Những phát hiện khảo cổ gần đây củng cố thêm giả thuyết về giao thương đường biển thời kỳ đầu.',
      ARRAY['confirm', 'substantiate', 'verify']::text[],
      'Từ khóa hay gặp trong IELTS Reading dạng Matching Statements.',
      12
    ),
    (
      'complacent',
      'tự mãn, chủ quan không cảnh giác trước rủi ro',
      'adjective',
      '/kəmˈpleɪ.sənt/',
      'Companies cannot afford to become complacent despite strong annual profits.',
      'Các công ty không thể chủ quan tự mãn dù lợi nhuận hàng năm đang ở mức cao.',
      ARRAY['self-satisfied', 'smug', 'unconcerned']::text[],
      'Danh từ: complacency (sự tự mãn).',
      13
    ),
    (
      'unprecedented',
      'chưa từng có tiền lệ trong lịch sử',
      'adjective',
      '/ʌnˈpres.ə.den.t̬ɪd/',
      'Remote work expanded at an unprecedented pace following global digitalization.',
      'Làm việc từ xa đã mở rộng với tốc độ chưa từng có sau làn sóng số hóa toàn cầu.',
      ARRAY['unparalleled', 'unmatched', 'novel']::text[],
      'Collocation: at an unprecedented rate / scale.',
      14
    ),
    (
      'ambiguous',
      'mơ hồ, tối nghĩa, có thể hiểu theo nhiều cách',
      'adjective',
      '/æmˈbɪɡ.ju.əs/',
      'Ambiguous wording in legislation often leads to inconsistent enforcement.',
      'Cách diễn đạt mơ hồ trong luật pháp thường dẫn đến việc thực thi thiếu nhất quán.',
      ARRAY['vague', 'unclear', 'equivocal']::text[],
      'Trái nghĩa: explicit, unambiguous.',
      15
    ),
    (
      'incentivize',
      'khuyến khích, tạo động lực (thường bằng lợi ích cụ thể)',
      'verb',
      '/ɪnˈsen.t̬ɪ.vaɪz/',
      'Tax breaks can incentivize manufacturers to switch to solar power.',
      'Ưu đãi thuế có thể tạo động lực cho các nhà sản xuất chuyển sang dùng năng lượng mặt trời.',
      ARRAY['motivate', 'encourage', 'stimulate']::text[],
      'Cấu trúc: incentivize + someone + to do something.',
      16
    ),
    (
      'ephemeral',
      'ngắn ngủi, chóng tàn, chỉ tồn tại nhất thời',
      'adjective',
      '/ɪˈfem.ɚ.əl/',
      'Viral fame on social media is often ephemeral compared to lasting artistic merit.',
      'Sự nổi tiếng lan truyền trên mạng xã hội thường chóng tàn so với giá trị nghệ thuật bền vững.',
      ARRAY['short-lived', 'transient', 'fleeting']::text[],
      'Rất ấn tượng khi viết về xu hướng xã hội hoặc văn hóa tiêu dùng.',
      17
    ),
    (
      'empirical',
      'dựa trên thực nghiệm, quan sát thực tế chứ không chỉ lý thuyết',
      'adjective',
      '/ɪmˈpɪr.ɪ.kəl/',
      'The researchers provided empirical evidence linking sleep quality to memory retention.',
      'Các nhà nghiên cứu đã cung cấp bằng chứng thực nghiệm liên kết chất lượng giấc ngủ với khả năng ghi nhớ.',
      ARRAY['observational', 'experimental', 'factual']::text[],
      'Collocation: empirical evidence / data / research.',
      18
    ),
    (
      'culminate',
      'lên đến đỉnh điểm, kết thúc bằng một kết quả lớn',
      'verb',
      '/ˈkʌl.mə.neɪt/',
      'Years of international negotiation culminated in a landmark climate accord.',
      'Nhiều năm đàm phán quốc tế đã đi đến kết quả là một hiệp ước khí hậu mang tính bước ngoặt.',
      ARRAY['peak', 'climax', 'conclude']::text[],
      'Luôn đi với giới từ "in": culminate in + danh từ.',
      19
    ),
    (
      'predominant',
      'chiếm ưu thế, phổ biến nhất, nổi trội hơn cả',
      'adjective',
      '/prɪˈdɑː.mə.nənt/',
      'Fossil fuels remain the predominant source of energy in several developing nations.',
      'Nhiên liệu hóa thạch vẫn là nguồn năng lượng chủ đạo tại một số quốc gia đang phát triển.',
      ARRAY['dominant', 'principal', 'prevailing']::text[],
      'Trạng từ: predominantly (chủ yếu là).',
      20
    ),
    (
      'tangible',
      'hữu hình, rõ ràng có thể đo đếm hoặc cảm nhận thực tế',
      'adjective',
      '/ˈtæn.dʒə.bəl/',
      'Voters expect tangible improvements in public schools rather than vague slogans.',
      'Cử tri kỳ vọng những cải thiện rõ rệt tại các trường công thay vì những khẩu hiệu chung chung.',
      ARRAY['concrete', 'measurable', 'palpable']::text[],
      'Trái nghĩa: intangible (vô hình). Collocation: tangible benefits / results.',
      21
    ),
    (
      'curb',
      'kiềm chế, hạn chế lại (lạm phát, khí thải, thói quen xấu)',
      'verb',
      '/kɝːb/',
      'Stricter regulations were enacted to curb carbon emissions from heavy industry.',
      'Các quy định chặt chẽ hơn đã được ban hành nhằm kiềm chế lượng khí thải carbon từ công nghiệp nặng.',
      ARRAY['restrain', 'limit', 'contain']::text[],
      'Động từ ngắn gọn nhưng chuẩn văn phong báo chí và IELTS.',
      22
    ),
    (
      'conducive',
      'tạo điều kiện thuận lợi cho việc gì phát triển',
      'adjective',
      '/kənˈduː.sɪv/',
      'A quiet library environment is highly conducive to deep concentration.',
      'Môi trường thư viện yên tĩnh rất thuận lợi cho sự tập trung sâu.',
      ARRAY['favorable', 'beneficial', 'helpful']::text[],
      'Cấu trúc cố định: be conducive to + noun / V-ing.',
      23
    ),
    (
      'paradox',
      'nghịch lý (hai điều có vẻ mâu thuẫn nhưng đều đúng)',
      'noun',
      '/ˈper.ə.dɑːks/',
      'It is a modern paradox that people feel lonelier despite constant digital connectivity.',
      'Một nghịch lý thời hiện đại là con người cảm thấy cô đơn hơn dù luôn kết nối số liên tục.',
      ARRAY['contradiction', 'irony', 'anomaly']::text[],
      'Tính từ tương ứng: paradoxical (mang tính nghịch lý).',
      24
    ),
    (
      'sustainable',
      'bền vững, có thể duy trì lâu dài mà không cạn kiệt tài nguyên',
      'adjective',
      '/səˈsteɪ.nə.bəl/',
      'Transitioning to sustainable agriculture requires long-term investment in soil health.',
      'Chuyển đổi sang nông nghiệp bền vững đòi hỏi đầu tư dài hạn vào chất lượng đất.',
      ARRAY['viable', 'eco-friendly', 'enduring']::text[],
      'Danh từ: sustainability (tính bền vững).',
      25
    )
) AS v(
  front_text,
  back_text,
  part_of_speech,
  ipa,
  example_sentence,
  example_translation,
  synonyms,
  usage_note,
  position
)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.cards c
  WHERE c.deck_id = d.id
    AND lower(trim(c.front_text)) = lower(trim(v.front_text))
);

-- ----------------------------------------------------------------------------
-- DECK 3: Cụm động từ thông dụng hàng ngày (Daily Phrasal Verbs - A2/B1) — 25 cards
-- ----------------------------------------------------------------------------
WITH target_deck AS (
  INSERT INTO public.decks (
    slug,
    title,
    description,
    goal,
    topic,
    cefr_level,
    exam_tag,
    is_public
  )
  VALUES (
    'daily-phrasal-verbs-essential',
    'Cụm động từ thông dụng hàng ngày (A2–B1)',
    '25 cụm động từ xuất hiện dày đặc trong giao tiếp tự nhiên, phim ảnh và IELTS Speaking.',
    'vocabulary',
    'Daily Phrasal Verbs',
    'B1',
    NULL,
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    goal = EXCLUDED.goal,
    topic = EXCLUDED.topic,
    cefr_level = EXCLUDED.cefr_level,
    exam_tag = EXCLUDED.exam_tag
  RETURNING id
)
INSERT INTO public.cards (
  deck_id,
  front_text,
  back_text,
  part_of_speech,
  ipa,
  example_sentence,
  example_translation,
  synonyms,
  usage_note,
  position
)
SELECT
  d.id,
  v.front_text,
  v.back_text,
  v.part_of_speech,
  v.ipa,
  v.example_sentence,
  v.example_translation,
  v.synonyms,
  v.usage_note,
  v.position
FROM target_deck d
CROSS JOIN (
  VALUES
    (
      'wake up',
      'thức giấc, tỉnh ngủ',
      'phrasal_verb',
      '/weɪk ʌp/',
      'I usually wake up at 6:30 a.m. before my alarm even rings.',
      'Tôi thường thức dậy lúc 6 giờ 30 sáng trước cả khi chuông báo thức reo.',
      ARRAY['awaken', 'get up', 'rouse']::text[],
      'Phân biệt: "wake up" là mở mắt tỉnh ngủ, "get up" là bước ra khỏi giường.',
      1
    ),
    (
      'look forward to',
      'háo hức mong chờ điều gì sắp diễn ra',
      'phrasal_verb',
      '/lʊk ˈfɔːr.wɚd tuː/',
      'We are really looking forward to visiting Da Nang next month.',
      'Chúng tôi thực sự rất mong chờ chuyến thăm Đà Nẵng vào tháng tới.',
      ARRAY['anticipate', 'await eagerly', 'count down to']::text[],
      'Lưu ý kinh điển: "to" ở đây là giới từ nên sau nó dùng V-ing hoặc danh từ.',
      2
    ),
    (
      'run out of',
      'cạn kiệt, dùng hết sạch thứ gì đó',
      'phrasal_verb',
      '/rʌn aʊt ʌv/',
      'Oh no, we''ve run out of coffee beans—I need to buy more on my way home.',
      'Ôi không, chúng ta hết sạch hạt cà phê rồi — tôi phải mua thêm trên đường về.',
      ARRAY['exhaust', 'use up', 'deplete']::text[],
      'Cấu trúc: run out of + danh từ (time, money, battery, milk...).',
      3
    ),
    (
      'put off',
      'trì hoãn, hoãn lại đến lúc khác',
      'phrasal_verb',
      '/pʊt ɔːf/',
      'Don''t put off studying for your exam until the night before.',
      'Đừng trì hoãn việc ôn thi đến tận đêm trước ngày thi nhé.',
      ARRAY['postpone', 'delay', 'defer']::text[],
      'Theo sau bởi V-ing hoặc danh từ: put off + doing something.',
      4
    ),
    (
      'give up',
      'từ bỏ (một thói quen hoặc nỗ lực)',
      'phrasal_verb',
      '/ɡɪv ʌp/',
      'She gave up sugary drinks and noticed more energy within two weeks.',
      'Cô ấy đã bỏ đồ uống có đường và cảm thấy tràn đầy năng lượng hơn chỉ sau hai tuần.',
      ARRAY['quit', 'abandon', 'stop']::text[],
      'Theo sau bởi danh từ hoặc V-ing: never give up learning!',
      5
    ),
    (
      'get along with',
      'hòa hợp, có mối quan hệ tốt đẹp với ai',
      'phrasal_verb',
      '/ɡet əˈlɔːŋ wɪð/',
      'Luckily, I get along really well with all of my new roommates.',
      'May mắn là tôi rất hợp tính với tất cả các bạn cùng phòng mới.',
      ARRAY['bond with', 'be friendly with', 'harmonize']::text[],
      'Có thể nói gọn "We get along" khi không nhắc đối tượng cụ thể.',
      6
    ),
    (
      'turn down',
      'từ chối (lời mời, đề nghị) hoặc vặn nhỏ âm lượng',
      'phrasal_verb',
      '/tɝːn daʊn/',
      'He turned down the job offer because the commute was too long.',
      'Anh ấy đã từ chối lời mời làm việc vì quãng đường đi lại quá xa.',
      ARRAY['reject', 'decline', 'lower']::text[],
      'Trái nghĩa khi dùng cho âm thanh: "turn up" (vặn to lên).',
      7
    ),
    (
      'bring up',
      'nhắc tới một chủ đề hoặc nuôi nấng trẻ nhỏ',
      'phrasal_verb',
      '/brɪŋ ʌp/',
      'I didn''t want to bring up the argument during dinner.',
      'Tôi không muốn nhắc lại chuyện tranh cãi đó trong bữa tối.',
      ARRAY['mention', 'raise', 'raise children']::text[],
      'Có 2 nghĩa rất thông dụng trong giao tiếp và bài đọc.',
      8
    ),
    (
      'catch up with',
      'bắt kịp ai đó hoặc hàn huyên cập nhật tin tức sau thời gian xa cách',
      'phrasal_verb',
      '/kætʃ ʌp wɪð/',
      'Let''s grab coffee this weekend so we can catch up!',
      'Cuối tuần này đi cà phê nhé để tụi mình hàn huyên cập nhật chuyện dạo này!',
      ARRAY['reconnect', 'keep pace with', 'reach']::text[],
      'Cụm cực kỳ tự nhiên khi rủ bạn bè gặp mặt.',
      9
    ),
    (
      'look after',
      'chăm sóc, trông nom ai đó hoặc vật nuôi/đồ đạc',
      'phrasal_verb',
      '/lʊk ˈæf.tɚ/',
      'Can you look after my cat while I''m away in Hue for three days?',
      'Bạn trông giúp con mèo của mình trong 3 ngày mình đi Huế được không?',
      ARRAY['take care of', 'watch over', 'tend to']::text[],
      'Không tách giới từ "after" khỏi "look".',
      10
    ),
    (
      'find out',
      'tìm ra, phát hiện ra thông tin sự thật',
      'phrasal_verb',
      '/faɪnd aʊt/',
      'I just found out that our flight leaves an hour earlier than expected.',
      'Tôi vừa mới phát hiện ra chuyến bay của mình cất cánh sớm hơn dự kiến một tiếng.',
      ARRAY['discover', 'learn', 'uncover']::text[],
      'Thường theo sau bởi mệnh đề "that..." hoặc "about...".',
      11
    ),
    (
      'come across',
      'tình cờ bắt gặp ai đó hoặc tìm thấy thứ gì không chủ đích',
      'phrasal_verb',
      '/kʌm əˈkrɑːs/',
      'I came across an old photo album while cleaning the attic.',
      'Tôi tình cờ thấy một cuốn album ảnh cũ khi đang dọn gác mái.',
      ARRAY['stumble upon', 'encounter', 'run into']::text[],
      'Không chia bị động và không tách tân ngữ.',
      12
    ),
    (
      'work out',
      'tập thể dục, hoặc diễn ra suôn sẻ / giải quyết ổn thỏa',
      'phrasal_verb',
      '/wɝːk aʊt/',
      'Even though the plan changed, everything worked out great in the end.',
      'Dù kế hoạch có thay đổi nhưng cuối cùng mọi thứ đều diễn ra suôn sẻ.',
      ARRAY['exercise', 'succeed', 'solve']::text[],
      'Danh từ ghép "workout" (viết liền) chỉ buổi tập gym/thể thao.',
      13
    ),
    (
      'pick up',
      'đón ai đó bằng xe, nhặt lên, hoặc học lỏm nhanh',
      'phrasal_verb',
      '/pɪk ʌp/',
      'Could you pick me up from the train station around 7 p.m.?',
      'Bạn đón mình ở ga tàu khoảng 7 giờ tối được không?',
      ARRAY['collect', 'fetch', 'learn casually']::text[],
      'Nếu tân ngữ là đại từ ("me", "it"), bắt buộc đặt ở giữa: "pick me up".',
      14
    ),
    (
      'break down',
      'bị hỏng hóc (xe cộ, máy móc) hoặc suy sụp cảm xúc / chia nhỏ vấn đề',
      'phrasal_verb',
      '/breɪk daʊn/',
      'My scooter broke down halfway to work, so I had to call a mechanic.',
      'Xe máy của tôi bị hỏng giữa đường đi làm nên tôi phải gọi thợ sửa.',
      ARRAY['malfunction', 'collapse', 'analyze']::text[],
      'Rất hay gặp trong cả giao tiếp đời thường và ngữ cảnh công việc ("break down the task").',
      15
    ),
    (
      'calm down',
      'bình tĩnh lại, hạ hỏa',
      'phrasal_verb',
      '/kɑːm daʊn/',
      'Take a deep breath and calm down before answering the message.',
      'Hít thở sâu và bình tĩnh lại trước khi trả lời tin nhắn đó nhé.',
      ARRAY['relax', 'settle down', 'cool off']::text[],
      'Có thể dùng "calm someone down" (trấn an ai đó).',
      16
    ),
    (
      'hang out',
      'tụ tập đi chơi, thư giãn cùng bạn bè',
      'phrasal_verb',
      '/hæŋ aʊt/',
      'Teenagers love to hang out at cozy cafes on Sunday afternoons.',
      'Giới trẻ rất thích tụ tập ở các quán cà phê ấm cúng vào chiều Chủ nhật.',
      ARRAY['chill', 'spend time', 'socialize']::text[],
      'Cụm động từ cực kỳ phổ biến trong hội thoại thân mật.',
      17
    ),
    (
      'show up',
      'xuất hiện, có mặt (tại điểm hẹn/buổi họp)',
      'phrasal_verb',
      '/ʃoʊ ʌp/',
      'He finally showed up twenty minutes after the movie had started.',
      'Cuối cùng anh ấy cũng có mặt sau khi bộ phim đã chiếu được hai mươi phút.',
      ARRAY['arrive', 'appear', 'turn up']::text[],
      'Thân mật hơn "arrive", hay dùng khi ai đến muộn hoặc bất ngờ xuất hiện.',
      18
    ),
    (
      'take off',
      'cất cánh (máy bay) hoặc cởi bỏ (quần áo, giày dép)',
      'phrasal_verb',
      '/teɪk ɔːf/',
      'Please take off your shoes at the entrance before coming inside.',
      'Vui lòng cởi giày ở cửa trước khi bước vào bên trong.',
      ARRAY['depart', 'remove', 'soar']::text[],
      'Còn có nghĩa là "cất cánh" hoặc "phất lên nhanh chóng" (sự nghiệp/sản phẩm).',
      19
    ),
    (
      'fill in',
      'điền thông tin vào biểu mẫu hoặc làm thay tạm thời cho ai',
      'phrasal_verb',
      '/fɪl ɪn/',
      'Please fill in your contact details at the top of the registration form.',
      'Vui lòng điền thông tin liên hệ của bạn vào phần đầu phiếu đăng ký.',
      ARRAY['complete', 'fill out', 'substitute']::text[],
      'Anh-Mỹ hay dùng "fill out a form", còn "fill in" dùng cho ô trống hoặc thay ca.',
      20
    ),
    (
      'go over',
      'xem lại, rà soát kỹ lưỡng một lần nữa',
      'phrasal_verb',
      '/ɡoʊ ˈoʊ.vɚ/',
      'Let''s go over your presentation slides one last time before the pitch.',
      'Hãy xem lại các slide thuyết trình một lần cuối trước khi trình bày nhé.',
      ARRAY['review', 'examine', 'check']::text[],
      'Thay thế tự nhiên cho "review carefully".',
      21
    ),
    (
      'make up',
      'bịa chuyện, làm hòa sau cãi vã, hoặc bù đắp lại',
      'phrasal_verb',
      '/meɪk ʌp/',
      'I worked on Saturday to make up for the day I took off.',
      'Tôi đã làm bù vào thứ Bảy cho ngày hôm trước xin nghỉ.',
      ARRAY['reconcile', 'invent', 'compensate']::text[],
      'Chú ý "make up for + something" nghĩa là bù đắp cho việc gì.',
      22
    ),
    (
      'carry on',
      'tiếp tục làm việc gì đó dù gặp gián đoạn',
      'phrasal_verb',
      '/ˈker.i ɑːn/',
      'Sorry for interrupting—please carry on with your story.',
      'Xin lỗi vì đã ngắt lời — bạn hãy tiếp tục câu chuyện của mình đi.',
      ARRAY['continue', 'keep going', 'proceed']::text[],
      'Thường đi với V-ing hoặc "with + noun".',
      23
    ),
    (
      'set up',
      'thiết lập, cài đặt (hệ thống/lịch hẹn) hoặc thành lập công ty',
      'phrasal_verb',
      '/set ʌp/',
      'It took less than ten minutes to set up the new Wi-Fi router.',
      'Chỉ mất chưa đầy mười phút để cài đặt xong bộ phát Wi-Fi mới.',
      ARRAY['establish', 'configure', 'arrange']::text[],
      'Danh từ ghép "setup" (viết liền) chỉ cấu hình hoặc sự sắp đặt.',
      24
    ),
    (
      'put on',
      'mặc vào, đeo vào (quần áo, kính) hoặc bật nhạc/tăng cân',
      'phrasal_verb',
      '/pʊt ɑːn/',
      'Put on a light jacket—it gets chilly near the river at night.',
      'Mặc thêm áo khoác mỏng đi — ban đêm gần sông trời se lạnh đấy.',
      ARRAY['wear', 'dress in', 'gain weight']::text[],
      'Trái nghĩa với "take off" (cởi ra).',
      25
    )
) AS v(
  front_text,
  back_text,
  part_of_speech,
  ipa,
  example_sentence,
  example_translation,
  synonyms,
  usage_note,
  position
)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.cards c
  WHERE c.deck_id = d.id
    AND lower(trim(c.front_text)) = lower(trim(v.front_text))
);

-- ----------------------------------------------------------------------------
-- DECK 4: Tiếng Anh Du lịch & Sân bay (Travel & Hospitality - A1/A2) — 20 cards
-- ----------------------------------------------------------------------------
WITH target_deck AS (
  INSERT INTO public.decks (
    slug,
    title,
    description,
    goal,
    topic,
    cefr_level,
    exam_tag,
    is_public
  )
  VALUES (
    'travel-hospitality-airport',
    'Tiếng Anh Du lịch, Khách sạn & Sân bay (A1–A2)',
    '20 từ vựng thiết yếu giúp bạn tự tin làm thủ tục sân bay, đặt phòng khách sạn và di chuyển nước ngoài.',
    'vocabulary',
    'Travel & Hospitality',
    'A2',
    NULL,
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    goal = EXCLUDED.goal,
    topic = EXCLUDED.topic,
    cefr_level = EXCLUDED.cefr_level,
    exam_tag = EXCLUDED.exam_tag
  RETURNING id
)
INSERT INTO public.cards (
  deck_id,
  front_text,
  back_text,
  part_of_speech,
  ipa,
  example_sentence,
  example_translation,
  synonyms,
  usage_note,
  position
)
SELECT
  d.id,
  v.front_text,
  v.back_text,
  v.part_of_speech,
  v.ipa,
  v.example_sentence,
  v.example_translation,
  v.synonyms,
  v.usage_note,
  v.position
FROM target_deck d
CROSS JOIN (
  VALUES
    (
      'boarding pass',
      'thẻ lên máy bay',
      'noun',
      '/ˈbɔːr.dɪŋ pæs/',
      'Please have your passport and boarding pass ready at the gate.',
      'Vui lòng chuẩn bị sẵn hộ chiếu và thẻ lên máy bay tại cửa ra tàu bay.',
      ARRAY['boarding card', 'flight pass']::text[],
      'Nhân viên sân bay sẽ quét mã vạch trên boarding pass trước khi bạn lên máy bay.',
      1
    ),
    (
      'check-in counter',
      'quầy làm thủ tục (sân bay hoặc khách sạn)',
      'noun',
      '/ˈtʃek.ɪn ˈkaʊn.t̬ɚ/',
      'The check-in counter for flight VN210 opens three hours before departure.',
      'Quầy làm thủ tục cho chuyến bay VN210 mở cửa trước giờ khởi hành ba tiếng.',
      ARRAY['check-in desk', 'reception']::text[],
      'Động từ là "check in" (tách rời), danh từ/tính từ thường nối bằng gạch ngang "check-in".',
      2
    ),
    (
      'carry-on luggage',
      'hành lý xách tay mang lên khoang máy bay',
      'noun',
      '/ˈker.i.ɑːn ˈlʌɡ.ɪdʒ/',
      'Each passenger is allowed one piece of carry-on luggage under 7 kilograms.',
      'Mỗi hành khách được phép mang một kiện hành lý xách tay dưới 7 kg.',
      ARRAY['hand baggage', 'cabin bag']::text[],
      'Không thêm "s" vào "luggage" (danh từ không đếm được).',
      3
    ),
    (
      'checked baggage',
      'hành lý ký gửi để dưới khoang hàng',
      'noun',
      '/tʃekt ˈbæɡ.ɪdʒ/',
      'You can drop off your checked baggage right after scanning your ID.',
      'Bạn có thể gửi hành lý ký gửi ngay sau khi quét giấy tờ tùy thân.',
      ARRAY['hold luggage', 'checked luggage']::text[],
      'Ghi nhớ cặp đối lập: carry-on (xách tay) vs. checked baggage (ký gửi).',
      4
    ),
    (
      'baggage claim',
      'khu vực nhận lại hành lý ký gửi sau khi hạ cánh',
      'noun',
      '/ˈbæɡ.ɪdʒ kleɪm/',
      'Follow the green signs to reach baggage claim carousel number 4.',
      'Hãy đi theo biển chỉ dẫn màu xanh để tới băng chuyền nhận hành lý số 4.',
      ARRAY['baggage reclaim', 'luggage belt']::text[],
      'Biển chỉ dẫn cực kỳ quen thuộc tại mọi sân bay quốc tế.',
      5
    ),
    (
      'departure gate',
      'cửa khởi hành (nơi hành khách chờ lên máy bay)',
      'noun',
      '/dɪˈpɑːr.tʃɚ ɡeɪt/',
      'Our departure gate was changed from B4 to B12 ten minutes ago.',
      'Cửa khởi hành của chúng ta vừa đổi từ B4 sang B12 cách đây mười phút.',
      ARRAY['boarding gate', 'gate']::text[],
      'Theo dõi bảng điện tử "Departures" để biết chính xác số gate.',
      6
    ),
    (
      'customs',
      'hải quan (nơi kiểm tra hàng hóa nhập cảnh)',
      'noun',
      '/ˈkʌs.təmz/',
      'Do you have any food or electronics to declare at customs?',
      'Bạn có thực phẩm hay đồ điện tử nào cần khai báo tại hải quan không?',
      ARRAY['border control', 'duty check']::text[],
      'Luôn có "s" ở cuối ("customs") khi mang nghĩa cơ quan hải quan.',
      7
    ),
    (
      'layover',
      'thời gian quá cảnh chờ chuyển tiếp giữa hai chuyến bay',
      'noun',
      '/ˈleɪˌoʊ.vɚ/',
      'We have a three-hour layover in Singapore before flying to Melbourne.',
      'Chúng tôi có ba tiếng quá cảnh ở Singapore trước khi bay tiếp tới Melbourne.',
      ARRAY['stopover', 'transit wait']::text[],
      'Layover thường dưới 24 tiếng; stopover thường lâu hơn (có thể ra ngoài tham quan).',
      8
    ),
    (
      'reservation',
      'sự đặt chỗ trước (phòng khách sạn, bàn ăn, vé)',
      'noun',
      '/ˌrez.ɚˈveɪ.ʃən/',
      'Hello, I have a hotel reservation for two nights under the name Minh Nguyen.',
      'Xin chào, tôi có đặt phòng khách sạn hai đêm dưới tên Minh Nguyen.',
      ARRAY['booking', 'appointment']::text[],
      'Cụm thông dụng: make a reservation (đặt chỗ), confirm a reservation.',
      9
    ),
    (
      'itinerary',
      'lịch trình chi tiết của chuyến đi',
      'noun',
      '/aɪˈtɪn.ə.rer.i/',
      'Our tour guide emailed the five-day Kyoto itinerary with restaurant tips.',
      'Hướng dẫn viên đã gửi email lịch trình năm ngày ở Kyoto kèm gợi ý nhà hàng.',
      ARRAY['travel plan', 'schedule', 'route']::text[],
      'Chú ý cách phát âm Anh-Mỹ: 5 âm tiết /aɪˈtɪn.ə.rer.i/.',
      10
    ),
    (
      'currency exchange',
      'quầy đổi ngoại tệ',
      'noun',
      '/ˈkɝː.ən.si ɪksˈtʃeɪndʒ/',
      'There is a 24-hour currency exchange counter right outside arrivals.',
      'Có một quầy đổi ngoại tệ mở cửa 24 giờ ngay bên ngoài sảnh đến.',
      ARRAY['money changer', 'bureau de change']::text[],
      'Hỏi tỷ giá: "What is today''s exchange rate?"',
      11
    ),
    (
      'aisle seat',
      'ghế ngồi cạnh lối đi trên máy bay hoặc tàu',
      'noun',
      '/aɪl siːt/',
      'I prefer an aisle seat on long flights so I can stretch my legs easily.',
      'Tôi thích ghế cạnh lối đi trên các chuyến bay dài để dễ duỗi chân.',
      ARRAY['corridor seat']::text[],
      'Chữ "s" trong "aisle" là âm câm (/aɪl/). Đối lập với "window seat" (ghế cửa sổ).',
      12
    ),
    (
      'delayed',
      'bị trễ giờ, bị hoãn khởi hành',
      'adjective',
      '/dɪˈleɪd/',
      'Our flight was delayed by forty minutes because of heavy fog.',
      'Chuyến bay của chúng tôi bị trễ bốn mươi phút do sương mù dày đặc.',
      ARRAY['postponed', 'late', 'behind schedule']::text[],
      'Phân biệt với "cancelled" (bị hủy hoàn toàn).',
      13
    ),
    (
      'concierge',
      'nhân viên hỗ trợ khách hàng tại khách sạn (đặt xe, tư vấn điểm chơi)',
      'noun',
      '/ˌkɑːn.siˈerʒ/',
      'The hotel concierge booked us great seats for tonight''s musical.',
      'Nhân viên hỗ trợ khách sạn đã đặt giúp chúng tôi chỗ ngồi đẹp cho vở nhạc kịch tối nay.',
      ARRAY['guest relations', 'hotel assistant']::text[],
      'Bạn có thể hỏi concierge bản đồ, taxi hoặc nhà hàng địa phương ngon.',
      14
    ),
    (
      'complimentary',
      'miễn phí (dịch vụ tặng kèm của khách sạn/hãng bay)',
      'adjective',
      '/ˌkɑːm.pləˈmen.t̬ɚ.i/',
      'All guests receive complimentary breakfast and high-speed Wi-Fi.',
      'Mọi khách lưu trú đều được tặng bữa sáng miễn phí và Wi-Fi tốc độ cao.',
      ARRAY['free of charge', 'included', 'on the house']::text[],
      'Phân biệt chính tả với "complementary" (bổ sung cho nhau).',
      15
    ),
    (
      'check out',
      'làm thủ tục trả phòng khách sạn',
      'phrasal_verb',
      '/tʃek aʊt/',
      'What time do we need to check out tomorrow morning?',
      'Sáng mai chúng ta cần làm thủ tục trả phòng lúc mấy giờ vậy?',
      ARRAY['vacate room', 'settle the bill']::text[],
      'Hỏi xin trả phòng trễ: "Could I request a late check-out?"',
      16
    ),
    (
      'shuttle bus',
      'xe buýt trung chuyển (giữa sân bay và khách sạn/nhà ga)',
      'noun',
      '/ˈʃʌt̬.əl bʌs/',
      'The free airport shuttle bus runs every twenty minutes from Terminal 2.',
      'Xe buýt trung chuyển sân bay miễn phí chạy hai mươi phút một chuyến từ Nhà ga T2.',
      ARRAY['airport transfer', 'courtesy coach']::text[],
      'Rất tiết kiệm hơn taxi khi đi một mình hoặc theo nhóm nhỏ.',
      17
    ),
    (
      'round-trip ticket',
      'vé khứ hồi (bao gồm cả chiều đi và chiều về)',
      'noun',
      '/ˌraʊndˈtrɪp ˈtɪk.ɪt/',
      'Buying a round-trip ticket is usually cheaper than two one-way tickets.',
      'Mua vé khứ hồi thường rẻ hơn so với mua hai vé một chiều riêng lẻ.',
      ARRAY['return ticket', 'two-way ticket']::text[],
      'Anh-Mỹ dùng "round-trip ticket", Anh-Anh hay dùng "return ticket".',
      18
    ),
    (
      'souvenir',
      'quà lưu niệm mua khi đi du lịch',
      'noun',
      '/ˌsuː.vəˈnɪr/',
      'I bought handmade ceramic mugs as souvenirs for my coworkers.',
      'Tôi đã mua những chiếc cốc gốm thủ công làm quà lưu niệm cho đồng nghiệp.',
      ARRAY['keepsake', 'memento', 'gift']::text[],
      'Lưu ý trọng âm rơi vào âm tiết thứ ba: /ˌsuː.vəˈnɪr/.',
      19
    ),
    (
      'get lost',
      'bị lạc đường',
      'phrase',
      '/ɡet lɑːst/',
      'Download an offline map so you don''t get lost in the old quarter.',
      'Hãy tải bản đồ ngoại tuyến để bạn không bị lạc đường trong khu phố cổ nhé.',
      ARRAY['lose one''s way', 'go astray']::text[],
      'Câu hỏi đường lịch sự: "Excuse me, I''m lost. Could you point me toward...?"',
      20
    )
) AS v(
  front_text,
  back_text,
  part_of_speech,
  ipa,
  example_sentence,
  example_translation,
  synonyms,
  usage_note,
  position
)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.cards c
  WHERE c.deck_id = d.id
    AND lower(trim(c.front_text)) = lower(trim(v.front_text))
);

-- ----------------------------------------------------------------------------
-- DECK 5: Từ vựng TOEIC Tài chính & Hợp đồng (TOEIC Business - B1/B2) — 25 cards
-- ----------------------------------------------------------------------------
WITH target_deck AS (
  INSERT INTO public.decks (
    slug,
    title,
    description,
    goal,
    topic,
    cefr_level,
    exam_tag,
    is_public
  )
  VALUES (
    'toeic-finance-contracts',
    'Từ vựng TOEIC Tài chính & Hợp đồng (B1–B2)',
    '25 từ vựng trọng tâm chuyên xuất hiện trong đề TOEIC Part 5, 6, 7 chủ đề tài chính, hóa đơn và hợp đồng.',
    'exam_prep',
    'TOEIC Business',
    'B2',
    'TOEIC',
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    goal = EXCLUDED.goal,
    topic = EXCLUDED.topic,
    cefr_level = EXCLUDED.cefr_level,
    exam_tag = EXCLUDED.exam_tag
  RETURNING id
)
INSERT INTO public.cards (
  deck_id,
  front_text,
  back_text,
  part_of_speech,
  ipa,
  example_sentence,
  example_translation,
  synonyms,
  usage_note,
  position
)
SELECT
  d.id,
  v.front_text,
  v.back_text,
  v.part_of_speech,
  v.ipa,
  v.example_sentence,
  v.example_translation,
  v.synonyms,
  v.usage_note,
  v.position
FROM target_deck d
CROSS JOIN (
  VALUES
    (
      'invoice',
      'hóa đơn yêu cầu thanh toán tiền hàng/dịch vụ',
      'noun',
      '/ˈɪn.vɔɪs/',
      'Please settle invoice #4082 within 30 days of the issue date.',
      'Vui lòng thanh toán hóa đơn số #4082 trong vòng 30 ngày kể từ ngày phát hành.',
      ARRAY['bill', 'statement', 'account']::text[],
      'Động từ: issue an invoice (xuất hóa đơn), pay/settle an invoice.',
      1
    ),
    (
      'reimburse',
      'hoàn trả lại tiền (chi phí nhân viên đã ứng trước cho công ty)',
      'verb',
      '/ˌriː.ɪmˈbɝːs/',
      'The company will reimburse you for all approved hotel and meal expenses.',
      'Công ty sẽ hoàn trả cho bạn toàn bộ chi phí khách sạn và ăn uống đã được duyệt.',
      ARRAY['refund', 'compensate', 'pay back']::text[],
      'Danh từ cực hay thi TOEIC: reimbursement (khoản tiền hoàn trả).',
      2
    ),
    (
      'revenue',
      'doanh thu (tổng số tiền thu được từ bán hàng/dịch vụ)',
      'noun',
      '/ˈrev.ə.nuː/',
      'Annual revenue rose by 18 percent following the launch of the enterprise plan.',
      'Doanh thu hàng năm tăng 18 phần trăm sau khi ra mắt gói dịch vụ doanh nghiệp.',
      ARRAY['income', 'turnover', 'earnings']::text[],
      'Phân biệt: revenue (tổng doanh thu) vs. profit (lợi nhuận sau khi trừ chi phí).',
      3
    ),
    (
      'expenditure',
      'khoản chi tiêu, kinh phí bỏ ra',
      'noun',
      '/ɪkˈspen.dɪ.tʃɚ/',
      'The committee reviewed capital expenditure for next year''s factory upgrade.',
      'Ủy ban đã rà soát khoản chi đầu tư cơ bản cho việc nâng cấp nhà máy năm tới.',
      ARRAY['expense', 'spending', 'outlay']::text[],
      'Hay đi cùng: reduce expenditure, capital expenditure (CapEx).',
      4
    ),
    (
      'clause',
      'điều khoản cụ thể trong hợp đồng hoặc văn bản pháp lý',
      'noun',
      '/klɔːz/',
      'Our legal counsel suggested revising the termination clause in section 8.',
      'Cố vấn pháp lý của chúng tôi đề xuất sửa lại điều khoản chấm dứt hợp đồng ở mục 8.',
      ARRAY['provision', 'stipulation', 'article']::text[],
      'Collocation TOEIC: confidentiality clause, penalty clause, termination clause.',
      5
    ),
    (
      'negotiate',
      'đàm phán, thương lượng các điều kiện hợp đồng/giá cả',
      'verb',
      '/nəˈɡoʊ.ʃi.eɪt/',
      'Both parties spent two weeks negotiating the exclusive distribution terms.',
      'Cả hai bên đã dành hai tuần để đàm phán các điều khoản phân phối độc quyền.',
      ARRAY['bargain', 'discuss terms', 'mediate']::text[],
      'Danh từ: negotiation (cuộc đàm phán), negotiable (có thể thương lượng).',
      6
    ),
    (
      'discrepancy',
      'sự sai lệch, không khớp nhau (giữa hai số liệu/chứng từ)',
      'noun',
      '/dɪˈskrep.ən.si/',
      'Accounting noticed a minor discrepancy between the receipt and the bank statement.',
      'Bộ phận kế toán phát hiện một sai lệch nhỏ giữa biên lai và sao kê ngân hàng.',
      ARRAY['inconsistency', 'mismatch', 'difference']::text[],
      'Từ rất quen thuộc trong TOEIC Part 7 email đối chiếu hóa đơn.',
      7
    ),
    (
      'comply with',
      'tuân thủ đúng (quy định, tiêu chuẩn, điều luật)',
      'phrasal_verb',
      '/kəmˈplaɪ wɪð/',
      'All suppliers must comply with strict international safety standards.',
      'Tất cả nhà cung cấp phải tuân thủ các tiêu chuẩn an toàn quốc tế nghiêm ngặt.',
      ARRAY['adhere to', 'abide by', 'obey']::text[],
      'Danh từ: compliance (sự tuân thủ), in compliance with.',
      8
    ),
    (
      'terminate',
      'chấm dứt, kết thúc hiệu lực (hợp đồng, thỏa thuận)',
      'verb',
      '/ˈtɝː.mə.neɪt/',
      'Either party may terminate the agreement with thirty days'' written notice.',
      'Mỗi bên đều có quyền chấm dứt thỏa thuận bằng thông báo văn bản trước ba mươi ngày.',
      ARRAY['end', 'cancel', 'void']::text[],
      'Thường thấy ở điều khoản kết thúc hợp đồng dịch vụ/lao động.',
      9
    ),
    (
      'allocate',
      'phân bổ, chia định mức (ngân sách, nguồn lực, thời gian)',
      'verb',
      '/ˈæl.ə.keɪt/',
      'We decided to allocate 30 percent of the budget to digital advertising.',
      'Chúng tôi quyết định phân bổ 30 phần trăm ngân sách cho quảng cáo kỹ thuật số.',
      ARRAY['assign', 'distribute', 'allot']::text[],
      'Cấu trúc: allocate + resource + to/for + purpose.',
      10
    ),
    (
      'audit',
      'kiểm toán, kiểm tra độc lập sổ sách tài chính',
      'noun',
      '/ˈɑː.dɪt/',
      'An external firm conducts an annual audit of our financial statements.',
      'Một công ty độc lập tiến hành kiểm toán thường niên các báo cáo tài chính của chúng tôi.',
      ARRAY['inspection', 'financial review', 'examination']::text[],
      'Vừa là danh từ vừa là động từ (audit the accounts).',
      11
    ),
    (
      'overdue',
      'quá hạn thanh toán hoặc quá hạn nộp',
      'adjective',
      '/ˌoʊ.vɚˈduː/',
      'An automatic reminder is emailed whenever a payment becomes overdue.',
      'Một thư nhắc tự động được gửi qua email bất cứ khi nào khoản thanh toán bị quá hạn.',
      ARRAY['past due', 'late', 'unpaid']::text[],
      'Hay gặp trong TOEIC: overdue balance, overdue invoice.',
      12
    ),
    (
      'collateral',
      'tài sản thế chấp để đảm bảo khoản vay',
      'noun',
      '/kəˈlæt̬.ɚ.əl/',
      'The bank requires commercial property as collateral for a loan of this size.',
      'Ngân hàng yêu cầu bất động sản thương mại làm tài sản thế chấp cho khoản vay quy mô này.',
      ARRAY['security', 'pledge', 'guarantee']::text[],
      'Danh từ không đếm được trong ngữ cảnh tài chính.',
      13
    ),
    (
      'amendment',
      'bản sửa đổi, phụ lục điều chỉnh hợp đồng hoặc quy định',
      'noun',
      '/əˈmend.mənt/',
      'Both CEOs signed an amendment extending the partnership for two more years.',
      'Hai tổng giám đốc đã ký phụ lục sửa đổi gia hạn hợp tác thêm hai năm nữa.',
      ARRAY['revision', 'modification', 'addendum']::text[],
      'Động từ: amend a contract (sửa đổi hợp đồng).',
      14
    ),
    (
      'liability',
      'trách nhiệm pháp lý hoặc khoản nợ phải trả trên bảng cân đối',
      'noun',
      '/ˌlaɪ.əˈbɪl.ə.t̬i/',
      'The insurance policy limits our financial liability in case of shipping damage.',
      'Hợp đồng bảo hiểm giới hạn trách nhiệm tài chính của chúng tôi nếu hàng hóa bị hư hại khi vận chuyển.',
      ARRAY['legal responsibility', 'obligation', 'debt']::text[],
      'Số nhiều "liabilities" dùng trong kế toán để chỉ các khoản nợ phải trả.',
      15
    ),
    (
      'remittance',
      'việc chuyển tiền thanh toán hoặc số tiền được gửi trả',
      'noun',
      '/rɪˈmɪt̬.əns/',
      'Please include your customer ID on the remittance slip for faster processing.',
      'Vui lòng ghi mã khách hàng trên phiếu chuyển tiền để được xử lý nhanh hơn.',
      ARRAY['payment', 'wire transfer', 'settlement']::text[],
      'Động từ gốc: remit (chuyển tiền thanh toán).',
      16
    ),
    (
      'breach of contract',
      'hành vi vi phạm hợp đồng',
      'phrase',
      '/briːtʃ ʌv ˈkɑːn.trækt/',
      'Sharing proprietary pricing lists with competitors constitutes a breach of contract.',
      'Việc chia sẻ bảng giá độc quyền cho đối thủ cạnh tranh cấu thành hành vi vi phạm hợp đồng.',
      ARRAY['contract violation', 'non-compliance', 'default']::text[],
      'Collocation pháp lý cực chuẩn hay xuất hiện trong TOEIC Part 7.',
      17
    ),
    (
      'quota',
      'hạn mức, chỉ tiêu doanh số hoặc sản lượng được giao',
      'noun',
      '/ˈkwoʊ.t̬ə/',
      'Every regional sales representative surpassed their Q3 quota ahead of schedule.',
      'Mỗi đại diện kinh doanh khu vực đều vượt chỉ tiêu quý 3 trước thời hạn.',
      ARRAY['target', 'allocation', 'limit']::text[],
      'Collocation: meet/exceed a sales quota.',
      18
    ),
    (
      'fiscal year',
      'năm tài chính (12 tháng kế toán của doanh nghiệp/chính phủ)',
      'noun',
      '/ˈfɪs.kəl jɪr/',
      'Our fiscal year runs from April 1 through March 31.',
      'Năm tài chính của chúng tôi tính từ ngày 1 tháng 4 đến hết ngày 31 tháng 3.',
      ARRAY['financial year', 'accounting year']::text[],
      'Thường viết tắt là FY (ví dụ: FY2026).',
      19
    ),
    (
      'subsidiary',
      'công ty con (thuộc sở hữu hoặc kiểm soát của công ty mẹ)',
      'noun',
      '/səbˈsɪd.i.er.i/',
      'The conglomerate opened a new manufacturing subsidiary in northern Vietnam.',
      'Tập đoàn đã mở một công ty con chuyên sản xuất mới tại miền Bắc Việt Nam.',
      ARRAY['branch', 'affiliate', 'division']::text[],
      'Đối lập với "parent company" (công ty mẹ).',
      20
    ),
    (
      'endorse',
      'ký hậu (séc), chứng thực hoặc công khai ủng hộ thương hiệu',
      'verb',
      '/ɪnˈdɔːrs/',
      'Make sure to endorse the back of the check before depositing it at the bank.',
      'Hãy nhớ ký xác nhận vào mặt sau tờ séc trước khi nộp tại ngân hàng.',
      ARRAY['sign', 'back', 'approve']::text[],
      'Danh từ: endorsement (sự chứng thực / quảng bá thương hiệu).',
      21
    ),
    (
      'waive',
      'miễn trừ (phí, điều kiện, quyền lợi) tự nguyện',
      'verb',
      '/weɪv/',
      'The bank agreed to waive the annual maintenance fee for premium accounts.',
      'Ngân hàng đồng ý miễn phí duy trì thường niên cho các tài khoản hạng cao cấp.',
      ARRAY['exempt', 'forgo', 'drop']::text[],
      'Phân biệt đồng âm với "wave" (vẫy tay / làn sóng). Danh từ: waiver.',
      22
    ),
    (
      'procurement',
      'hoạt động thu mua, đấu thầu trang thiết bị và nguyên vật liệu',
      'noun',
      '/prəˈkjʊr.mənt/',
      'The procurement department evaluates bids from three logistics vendors.',
      'Phòng thu mua đang đánh giá hồ sơ chào giá từ ba nhà cung cấp dịch vụ vận chuyển.',
      ARRAY['purchasing', 'acquisition', 'sourcing']::text[],
      'Chức danh phổ biến trong doanh nghiệp: Procurement Manager.',
      23
    ),
    (
      'lucrative',
      'sinh lời cao, béo bở về mặt tài chính',
      'adjective',
      '/ˈluː.krə.t̬ɪv/',
      'Securing a government infrastructure contract proved highly lucrative for the firm.',
      'Giành được hợp đồng hạ tầng của chính phủ đã mang lại lợi nhuận rất cao cho công ty.',
      ARRAY['profitable', 'rewarding', 'high-yielding']::text[],
      'Thay thế tự nhiên và cao cấp cho "very profitable".',
      24
    ),
    (
      'binding',
      'có tính ràng buộc pháp lý bắt buộc phải thực thi',
      'adjective',
      '/ˈbaɪn.dɪŋ/',
      'Once both directors sign the document, the terms become legally binding.',
      'Một khi cả hai giám đốc ký vào văn bản, các điều khoản sẽ có hiệu lực ràng buộc pháp lý.',
      ARRAY['obligatory', 'enforceable', 'mandatory']::text[],
      'Collocation TOEIC kinh điển: legally binding agreement / non-binding.',
      25
    )
) AS v(
  front_text,
  back_text,
  part_of_speech,
  ipa,
  example_sentence,
  example_translation,
  synonyms,
  usage_note,
  position
)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.cards c
  WHERE c.deck_id = d.id
    AND lower(trim(c.front_text)) = lower(trim(v.front_text))
);

-- ============================================================================
-- Optional Sample Seed Data for English EdTech Platform
-- Run AFTER 0001_initial_schema.sql in Supabase SQL Editor.
-- ============================================================================

WITH inserted_deck AS (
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
    'ielts-academic-core-vocab',
    'IELTS Academic Core Vocabulary',
    'Từ vựng học thuật thiết yếu cho Writing & Reading IELTS Band 7.0+.',
    'exam_prep',
    'IELTS Academic',
    'B2',
    'IELTS',
    true
  )
  ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title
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
  audio_url,
  position
)
SELECT
  inserted_deck.id,
  v.front_text,
  v.back_text,
  v.part_of_speech,
  v.ipa,
  v.example_sentence,
  v.example_translation,
  v.synonyms,
  v.usage_note,
  v.audio_url,
  v.position
FROM inserted_deck
CROSS JOIN (
  VALUES
    (
      'ubiquitous',
      'có mặt ở khắp mọi nơi, phổ biến',
      'adjective',
      '/juːˈbɪk.wɪ.təs/',
      'Smartphones have become ubiquitous in modern classrooms.',
      'Điện thoại thông minh đã trở nên phổ biến ở khắp các lớp học hiện đại.',
      ARRAY['omnipresent', 'pervasive', 'widespread'],
      'Thường đi với danh từ như technology, presence, influence.',
      'https://example.com/audio/ubiquitous.mp3',
      1
    ),
    (
      'mitigate',
      'làm giảm nhẹ, xoa dịu (tác động xấu)',
      'verb',
      '/ˈmɪt.ɪ.ɡeɪt/',
      'Governments must take steps to mitigate the effects of climate change.',
      'Chính phủ cần có biện pháp giảm nhẹ tác động của biến đổi khí hậu.',
      ARRAY['alleviate', 'lessen', 'reduce'],
      'Collocation hay gặp: mitigate the risk / impact / effects.',
      'https://example.com/audio/mitigate.mp3',
      2
    )
) AS v(front_text, back_text, part_of_speech, ipa, example_sentence, example_translation, synonyms, usage_note, audio_url, position);

WITH inserted_quiz AS (
  INSERT INTO public.quizzes (
    slug,
    title,
    description,
    goal,
    skill,
    cefr_level,
    exam_tag,
    time_limit_seconds,
    pass_score_percent,
    is_published
  )
  VALUES (
    'grammar-b2-conditionals-inversion',
    'B2 Grammar Check: Conditionals & Inversion',
    'Kiểm tra tổng hợp câu điều kiện và đảo ngữ với 3 dạng câu hỏi tự động.',
    'grammar',
    'grammar',
    'B2',
    'IELTS',
    600,
    70.00,
    true
  )
  ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title
  RETURNING id
)
INSERT INTO public.questions (
  quiz_id,
  question_type,
  prompt,
  question_data,
  correct_answer,
  explanation,
  grammar_topic,
  points,
  order_index
)
SELECT
  inserted_quiz.id,
  q.question_type,
  q.prompt,
  q.question_data,
  q.correct_answer,
  q.explanation,
  q.grammar_topic,
  q.points,
  q.order_index
FROM inserted_quiz
CROSS JOIN (
  VALUES
    (
      'multiple_choice',
      'Hardly _____ the station when the train departed.',
      '{"options":[{"id":"A","text":"I had reached"},{"id":"B","text":"had I reached"},{"id":"C","text":"did I reach"},{"id":"D","text":"I reached"}]}'::jsonb,
      '{"option_id":"B"}'::jsonb,
      'Cấu trúc đảo ngữ với "Hardly + had + S + V3/ed + when + S + V2/ed".',
      'Inversion',
      1,
      1
    ),
    (
      'fill_in_blank',
      'If she _____ (study) harder last semester, she would have passed the exam.',
      '{"blanks_count":1,"case_sensitive":false,"hint":"Third conditional (past unreal)"}'::jsonb,
      '{"blanks":[["had studied","''d studied"]]}'::jsonb,
      'Câu điều kiện loại 3 diễn tả giả định trái ngược quá khứ: If + S + had + V3/ed.',
      'Conditionals',
      1,
      2
    ),
    (
      'sentence_order',
      'Sắp xếp các cụm từ sau thành câu đảo ngữ đúng ngữ pháp:',
      '{"tokens":[{"id":"t1","text":"Seldom"},{"id":"t2","text":"have I"},{"id":"t3","text":"witnessed"},{"id":"t4","text":"such remarkable"},{"id":"t5","text":"progress."}]}'::jsonb,
      '{"ordered_token_ids":["t1","t2","t3","t4","t5"],"expected_sentence":"Seldom have I witnessed such remarkable progress."}'::jsonb,
      'Trạng từ phủ định đứng đầu câu ("Seldom") kéo theo đảo trợ động từ "have" lên trước chủ ngữ "I".',
      'Inversion',
      2,
      3
    )
) AS q(question_type, prompt, question_data, correct_answer, explanation, grammar_topic, points, order_index);

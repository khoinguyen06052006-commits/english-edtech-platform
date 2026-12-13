-- ============================================================================
-- English EdTech Platform - Initial PostgreSQL Schema for Supabase
-- Features:
--   1. User Profiles & Role Helper (student / admin)
--   2. Smart Flashcard System (SRS - SuperMemo SM-2): decks, cards, user_card_progress
--   3. Automated Testing System: quizzes, questions (MC4, Fill-in-Blank, Sentence Order), quiz_attempts
--   4. Automated Triggers (updated_at, new user profile, deck/quiz counters)
--   5. Row Level Security (RLS) Policies
--
-- Safe to paste and run directly in Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. UTILITY FUNCTIONS
-- ----------------------------------------------------------------------------

-- Automatically keep updated_at fresh on every UPDATE
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. PROFILES (Synced with auth.users for roles & learner preferences)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  full_name text,
  avatar_url text,
  role text NOT NULL DEFAULT 'student'
    CHECK (role IN ('student', 'admin')),
  target_goal text NOT NULL DEFAULT 'IELTS'
    CHECK (target_goal IN ('IELTS', 'TOEIC', 'Giao tiếp')),
  current_level text NOT NULL DEFAULT 'B1'
    CHECK (current_level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  daily_word_goal integer NOT NULL DEFAULT 20
    CHECK (daily_word_goal BETWEEN 1 AND 500),
  current_streak integer NOT NULL DEFAULT 0
    CHECK (current_streak >= 0),
  longest_streak integer NOT NULL DEFAULT 0
    CHECK (longest_streak >= 0),
  last_study_date date,
  timezone text NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- SECURITY DEFINER role helpers to avoid self-referential RLS recursion
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.get_my_role() = 'admin', false);
$$;

-- Auto-create profile whenever a user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_goal text;
BEGIN
  v_goal := CASE
    WHEN (NEW.raw_user_meta_data ->> 'target_goal') IN ('IELTS', 'TOEIC', 'Giao tiếp')
      THEN (NEW.raw_user_meta_data ->> 'target_goal')
    ELSE 'IELTS'
  END;

  INSERT INTO public.profiles (id, email, full_name, avatar_url, target_goal)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data ->> 'full_name',
      NEW.raw_user_meta_data ->> 'name',
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), '')
    ),
    NEW.raw_user_meta_data ->> 'avatar_url',
    v_goal
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. SMART FLASHCARD SYSTEM (SRS - SM-2)
-- ----------------------------------------------------------------------------

-- 3.1 Decks: categorized by learning goal, topic, CEFR level, and exam tag
CREATE TABLE IF NOT EXISTS public.decks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  goal text NOT NULL
    CHECK (goal IN ('vocabulary', 'grammar', 'exam_prep')),
  topic text NOT NULL,
  cefr_level text NOT NULL
    CHECK (cefr_level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'ALL')),
  exam_tag text, -- e.g. 'IELTS', 'TOEIC', 'THPTQG', NULL
  cover_image_url text,
  cards_count integer NOT NULL DEFAULT 0
    CHECK (cards_count >= 0),
  is_public boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_decks_goal_level_public
  ON public.decks (goal, cefr_level)
  WHERE is_public = true;

CREATE INDEX IF NOT EXISTS idx_decks_topic
  ON public.decks (topic);

CREATE INDEX IF NOT EXISTS idx_decks_created_by
  ON public.decks (created_by);

DROP TRIGGER IF EXISTS trg_decks_updated_at ON public.decks;
CREATE TRIGGER trg_decks_updated_at
  BEFORE UPDATE ON public.decks
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3.2 Cards: front/back content, IPA, examples, and audio URL
CREATE TABLE IF NOT EXISTS public.cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id uuid NOT NULL REFERENCES public.decks(id) ON DELETE CASCADE,
  front_text text NOT NULL,
  back_text text NOT NULL,
  part_of_speech text, -- e.g. 'noun', 'verb', 'adjective', 'phrasal_verb', 'grammar_rule'
  ipa text,            -- e.g. '/ˈres.ə.pi/'
  example_sentence text,
  example_translation text,
  synonyms text[] NOT NULL DEFAULT '{}',
  usage_note text,
  audio_url text,
  image_url text,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_cards_id_deck UNIQUE (id, deck_id)
);

CREATE INDEX IF NOT EXISTS idx_cards_deck_position
  ON public.cards (deck_id, position, created_at);

DROP TRIGGER IF EXISTS trg_cards_updated_at ON public.cards;
CREATE TRIGGER trg_cards_updated_at
  BEFORE UPDATE ON public.cards
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Maintain decks.cards_count automatically
CREATE OR REPLACE FUNCTION public.sync_deck_cards_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.decks
    SET cards_count = (SELECT count(*) FROM public.cards WHERE deck_id = NEW.deck_id)
    WHERE id = NEW.deck_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.decks
    SET cards_count = (SELECT count(*) FROM public.cards WHERE deck_id = OLD.deck_id)
    WHERE id = OLD.deck_id;
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' AND OLD.deck_id IS DISTINCT FROM NEW.deck_id THEN
    UPDATE public.decks
    SET cards_count = (SELECT count(*) FROM public.cards WHERE deck_id = OLD.deck_id)
    WHERE id = OLD.deck_id;
    UPDATE public.decks
    SET cards_count = (SELECT count(*) FROM public.cards WHERE deck_id = NEW.deck_id)
    WHERE id = NEW.deck_id;
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_cards_sync_deck_count ON public.cards;
CREATE TRIGGER trg_cards_sync_deck_count
  AFTER INSERT OR DELETE OR UPDATE OF deck_id ON public.cards
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_deck_cards_count();

-- 3.3 User Card Progress: SM-2 Spaced Repetition state per user & card
CREATE TABLE IF NOT EXISTS public.user_card_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_id uuid NOT NULL,
  deck_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'learning', 'review', 'relearning', 'mastered')),
  repetitions integer NOT NULL DEFAULT 0
    CHECK (repetitions >= 0),
  ease_factor numeric(4,2) NOT NULL DEFAULT 2.50
    CHECK (ease_factor >= 1.30),
  interval_days numeric(8,2) NOT NULL DEFAULT 0
    CHECK (interval_days >= 0),
  last_quality smallint
    CHECK (last_quality IS NULL OR (last_quality BETWEEN 0 AND 5)),
  next_review_at timestamptz NOT NULL DEFAULT now(),
  last_reviewed_at timestamptz,
  total_reviews integer NOT NULL DEFAULT 0
    CHECK (total_reviews >= 0),
  lapse_count integer NOT NULL DEFAULT 0
    CHECK (lapse_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_card_progress_user_card UNIQUE (user_id, card_id),
  CONSTRAINT fk_user_card_progress_card_deck
    FOREIGN KEY (card_id, deck_id)
    REFERENCES public.cards(id, deck_id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
);

-- Optimized indexes for SRS due-card queue queries
CREATE INDEX IF NOT EXISTS idx_user_card_progress_user_due
  ON public.user_card_progress (user_id, next_review_at);

CREATE INDEX IF NOT EXISTS idx_user_card_progress_user_deck_due
  ON public.user_card_progress (user_id, deck_id, next_review_at);

CREATE INDEX IF NOT EXISTS idx_user_card_progress_user_status
  ON public.user_card_progress (user_id, status);

DROP TRIGGER IF EXISTS trg_user_card_progress_updated_at ON public.user_card_progress;
CREATE TRIGGER trg_user_card_progress_updated_at
  BEFORE UPDATE ON public.user_card_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. AUTOMATED TESTING SYSTEM
-- ----------------------------------------------------------------------------

-- 4.1 Quizzes: categorized by goal, skill, and CEFR level
CREATE TABLE IF NOT EXISTS public.quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  goal text NOT NULL
    CHECK (goal IN ('vocabulary', 'grammar', 'exam_prep')),
  skill text NOT NULL
    CHECK (skill IN ('vocabulary', 'grammar', 'reading', 'listening', 'mixed')),
  cefr_level text NOT NULL
    CHECK (cefr_level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  exam_tag text, -- e.g. 'IELTS', 'TOEIC', 'THPTQG', NULL
  topic text,    -- e.g. 'Environment', 'Inversion', 'Office Communication'
  deck_id uuid REFERENCES public.decks(id) ON DELETE SET NULL,
  time_limit_seconds integer
    CHECK (time_limit_seconds IS NULL OR time_limit_seconds > 0),
  pass_score_percent numeric(5,2) NOT NULL DEFAULT 70.00
    CHECK (pass_score_percent >= 0 AND pass_score_percent <= 100),
  questions_count integer NOT NULL DEFAULT 0
    CHECK (questions_count >= 0),
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quizzes_published_filter
  ON public.quizzes (goal, skill, cefr_level)
  WHERE is_published = true;

CREATE INDEX IF NOT EXISTS idx_quizzes_deck_id
  ON public.quizzes (deck_id);

DROP TRIGGER IF EXISTS trg_quizzes_updated_at ON public.quizzes;
CREATE TRIGGER trg_quizzes_updated_at
  BEFORE UPDATE ON public.quizzes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4.2 Questions: polymorphic support for multiple_choice, fill_in_blank, sentence_order
-- Payload conventions:
--   1) multiple_choice:
--      question_data:  { "options": [{ "id": "A", "text": "..." }, ... (4 items)] }
--      correct_answer: { "option_id": "A" }
--   2) fill_in_blank:
--      question_data:  { "blanks_count": 1, "case_sensitive": false, "hint": "...", "word_bank": [] }
--      correct_answer: { "blanks": [["accepted_1", "accepted_2"]] }
--   3) sentence_order:
--      question_data:  { "tokens": [{ "id": "t1", "text": "Seldom" }, ...] }
--      correct_answer: { "ordered_token_ids": ["t1", ...], "expected_sentence": "..." }
CREATE TABLE IF NOT EXISTS public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  question_type text NOT NULL
    CHECK (question_type IN ('multiple_choice', 'fill_in_blank', 'sentence_order')),
  prompt text NOT NULL,
  passage text,
  audio_url text,
  question_data jsonb NOT NULL,
  correct_answer jsonb NOT NULL,
  explanation text,
  grammar_topic text,
  points integer NOT NULL DEFAULT 1
    CHECK (points > 0),
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_questions_payload_valid CHECK (
    CASE question_type
      WHEN 'multiple_choice' THEN
        jsonb_typeof(question_data -> 'options') = 'array'
        AND jsonb_array_length(question_data -> 'options') = 4
        AND jsonb_typeof(correct_answer -> 'option_id') = 'string'
      WHEN 'fill_in_blank' THEN
        jsonb_typeof(question_data -> 'blanks_count') = 'number'
        AND (question_data ->> 'blanks_count')::integer >= 1
        AND jsonb_typeof(correct_answer -> 'blanks') = 'array'
        AND jsonb_array_length(correct_answer -> 'blanks') = (question_data ->> 'blanks_count')::integer
      WHEN 'sentence_order' THEN
        jsonb_typeof(question_data -> 'tokens') = 'array'
        AND jsonb_array_length(question_data -> 'tokens') >= 2
        AND jsonb_typeof(correct_answer -> 'ordered_token_ids') = 'array'
        AND jsonb_array_length(correct_answer -> 'ordered_token_ids') = jsonb_array_length(question_data -> 'tokens')
      ELSE false
    END
  )
);

CREATE INDEX IF NOT EXISTS idx_questions_quiz_order
  ON public.questions (quiz_id, order_index, created_at);

DROP TRIGGER IF EXISTS trg_questions_updated_at ON public.questions;
CREATE TRIGGER trg_questions_updated_at
  BEFORE UPDATE ON public.questions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Maintain quizzes.questions_count automatically
CREATE OR REPLACE FUNCTION public.sync_quiz_questions_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.quizzes
    SET questions_count = (SELECT count(*) FROM public.questions WHERE quiz_id = NEW.quiz_id)
    WHERE id = NEW.quiz_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.quizzes
    SET questions_count = (SELECT count(*) FROM public.questions WHERE quiz_id = OLD.quiz_id)
    WHERE id = OLD.quiz_id;
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' AND OLD.quiz_id IS DISTINCT FROM NEW.quiz_id THEN
    UPDATE public.quizzes
    SET questions_count = (SELECT count(*) FROM public.questions WHERE quiz_id = OLD.quiz_id)
    WHERE id = OLD.quiz_id;
    UPDATE public.quizzes
    SET questions_count = (SELECT count(*) FROM public.questions WHERE quiz_id = NEW.quiz_id)
    WHERE id = NEW.quiz_id;
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_questions_sync_quiz_count ON public.questions;
CREATE TRIGGER trg_questions_sync_quiz_count
  AFTER INSERT OR DELETE OR UPDATE OF quiz_id ON public.questions
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_quiz_questions_count();

-- Safe public view omitting correct_answer & explanation for client rendering
CREATE OR REPLACE VIEW public.quiz_questions_public
WITH (security_invoker = true) AS
SELECT
  id,
  quiz_id,
  question_type,
  prompt,
  passage,
  audio_url,
  question_data,
  grammar_topic,
  points,
  order_index
FROM public.questions;

GRANT SELECT ON public.quiz_questions_public TO anon, authenticated;

-- 4.3 Quiz Attempts: score, duration, full answers, and wrong-answer history for mistake review
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  earned_points integer NOT NULL DEFAULT 0
    CHECK (earned_points >= 0),
  max_points integer NOT NULL DEFAULT 0
    CHECK (max_points >= 0),
  score_percent numeric(5,2) NOT NULL DEFAULT 0.00
    CHECK (score_percent >= 0 AND score_percent <= 100),
  is_passed boolean NOT NULL DEFAULT false,
  correct_count integer NOT NULL DEFAULT 0
    CHECK (correct_count >= 0),
  wrong_count integer NOT NULL DEFAULT 0
    CHECK (wrong_count >= 0),
  time_spent_seconds integer NOT NULL DEFAULT 0
    CHECK (time_spent_seconds >= 0),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  answers jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(answers) = 'array'),
  -- Snapshot of wrong answers for instant mistake review:
  -- [{ "question_id": "...", "question_type": "...", "prompt": "...", "grammar_topic": "...",
  --    "user_answer": {...}, "correct_answer": {...}, "explanation": "...", "reviewed": false }]
  wrong_answers jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(wrong_answers) = 'array'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_recent
  ON public.quiz_attempts (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_quiz
  ON public.quiz_attempts (user_id, quiz_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_mistakes_review
  ON public.quiz_attempts (user_id, completed_at DESC)
  WHERE status = 'completed' AND wrong_count > 0;

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_wrong_answers_gin
  ON public.quiz_attempts USING GIN (wrong_answers);

DROP TRIGGER IF EXISTS trg_quiz_attempts_updated_at ON public.quiz_attempts;
CREATE TRIGGER trg_quiz_attempts_updated_at
  BEFORE UPDATE ON public.quiz_attempts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4.4 Daily Study Logs (Streak & Progress Analytics)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.daily_study_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  study_date date NOT NULL,
  cards_reviewed integer NOT NULL DEFAULT 0
    CHECK (cards_reviewed >= 0),
  quizzes_completed integer NOT NULL DEFAULT 0
    CHECK (quizzes_completed >= 0),
  avg_score numeric(5,2) NOT NULL DEFAULT 0.00
    CHECK (avg_score >= 0 AND avg_score <= 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_daily_study_logs_user_date UNIQUE (user_id, study_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_study_logs_user_date
  ON public.daily_study_logs (user_id, study_date DESC);

DROP TRIGGER IF EXISTS trg_daily_study_logs_updated_at ON public.daily_study_logs;
CREATE TRIGGER trg_daily_study_logs_updated_at
  BEFORE UPDATE ON public.daily_study_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_card_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_study_logs ENABLE ROW LEVEL SECURITY;

-- 5.1 Policies for profiles
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own_without_role_escalation" ON public.profiles;
CREATE POLICY "profiles_update_own_without_role_escalation"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = public.get_my_role()
  );

DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_admin_all"
  ON public.profiles
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5.2 Policies for decks
DROP POLICY IF EXISTS "decks_select_public_or_owner" ON public.decks;
CREATE POLICY "decks_select_public_or_owner"
  ON public.decks
  FOR SELECT
  TO anon, authenticated
  USING (
    is_public = true
    OR auth.uid() = created_by
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "decks_insert_private_own_or_admin" ON public.decks;
DROP POLICY IF EXISTS "decks_insert_own_or_admin" ON public.decks;
CREATE POLICY "decks_insert_own_or_admin"
  ON public.decks
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR auth.uid() = created_by
  );

DROP POLICY IF EXISTS "decks_update_own_or_admin" ON public.decks;
CREATE POLICY "decks_update_own_or_admin"
  ON public.decks
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR auth.uid() = created_by
  );

DROP POLICY IF EXISTS "decks_delete_own_or_admin" ON public.decks;
CREATE POLICY "decks_delete_own_or_admin"
  ON public.decks
  FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by OR public.is_admin());

-- 5.3 Policies for cards
DROP POLICY IF EXISTS "cards_select_via_accessible_deck" ON public.cards;
CREATE POLICY "cards_select_via_accessible_deck"
  ON public.cards
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.decks d
      WHERE d.id = cards.deck_id
        AND (d.is_public = true OR d.created_by = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "cards_insert_deck_owner_or_admin" ON public.cards;
CREATE POLICY "cards_insert_deck_owner_or_admin"
  ON public.cards
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.decks d
      WHERE d.id = cards.deck_id
        AND (d.created_by = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "cards_update_deck_owner_or_admin" ON public.cards;
CREATE POLICY "cards_update_deck_owner_or_admin"
  ON public.cards
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.decks d
      WHERE d.id = cards.deck_id
        AND (d.created_by = auth.uid() OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.decks d
      WHERE d.id = cards.deck_id
        AND (d.created_by = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "cards_delete_deck_owner_or_admin" ON public.cards;
CREATE POLICY "cards_delete_deck_owner_or_admin"
  ON public.cards
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.decks d
      WHERE d.id = cards.deck_id
        AND (d.created_by = auth.uid() OR public.is_admin())
    )
  );

-- 5.4 Policies for user_card_progress
DROP POLICY IF EXISTS "user_card_progress_select_own" ON public.user_card_progress;
CREATE POLICY "user_card_progress_select_own"
  ON public.user_card_progress
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_card_progress_insert_own" ON public.user_card_progress;
CREATE POLICY "user_card_progress_insert_own"
  ON public.user_card_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM public.decks d
      WHERE d.id = user_card_progress.deck_id
        AND (d.is_public = true OR d.created_by = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "user_card_progress_update_own" ON public.user_card_progress;
CREATE POLICY "user_card_progress_update_own"
  ON public.user_card_progress
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM public.decks d
      WHERE d.id = user_card_progress.deck_id
        AND (d.is_public = true OR d.created_by = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "user_card_progress_delete_own" ON public.user_card_progress;
CREATE POLICY "user_card_progress_delete_own"
  ON public.user_card_progress
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 5.5 Policies for quizzes
DROP POLICY IF EXISTS "quizzes_select_published_or_admin" ON public.quizzes;
CREATE POLICY "quizzes_select_published_or_admin"
  ON public.quizzes
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "quizzes_admin_insert" ON public.quizzes;
CREATE POLICY "quizzes_admin_insert"
  ON public.quizzes
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "quizzes_admin_update" ON public.quizzes;
CREATE POLICY "quizzes_admin_update"
  ON public.quizzes
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "quizzes_admin_delete" ON public.quizzes;
CREATE POLICY "quizzes_admin_delete"
  ON public.quizzes
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 5.6 Policies for questions
-- Note: For production anti-cheating, query public.quiz_questions_public on the client
-- and grade attempts inside Next.js Server Actions / Route Handlers.
DROP POLICY IF EXISTS "questions_select_published_quiz_or_admin" ON public.questions;
CREATE POLICY "questions_select_published_quiz_or_admin"
  ON public.questions
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.quizzes q
      WHERE q.id = questions.quiz_id
        AND (q.is_published = true OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "questions_admin_insert" ON public.questions;
CREATE POLICY "questions_admin_insert"
  ON public.questions
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "questions_admin_update" ON public.questions;
CREATE POLICY "questions_admin_update"
  ON public.questions
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "questions_admin_delete" ON public.questions;
CREATE POLICY "questions_admin_delete"
  ON public.questions
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 5.7 Policies for quiz_attempts
DROP POLICY IF EXISTS "quiz_attempts_select_own_or_admin" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts_select_own_or_admin"
  ON public.quiz_attempts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "quiz_attempts_insert_own_published_quiz" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts_insert_own_published_quiz"
  ON public.quiz_attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM public.quizzes q
      WHERE q.id = quiz_attempts.quiz_id
        AND (q.is_published = true OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "quiz_attempts_update_own" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts_update_own"
  ON public.quiz_attempts
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "quiz_attempts_delete_own_or_admin" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts_delete_own_or_admin"
  ON public.quiz_attempts
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

-- 5.8 Policies for daily_study_logs
DROP POLICY IF EXISTS "daily_study_logs_select_own" ON public.daily_study_logs;
CREATE POLICY "daily_study_logs_select_own"
  ON public.daily_study_logs
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_study_logs_insert_own" ON public.daily_study_logs;
CREATE POLICY "daily_study_logs_insert_own"
  ON public.daily_study_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_study_logs_update_own" ON public.daily_study_logs;
CREATE POLICY "daily_study_logs_update_own"
  ON public.daily_study_logs
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_study_logs_delete_own" ON public.daily_study_logs;
CREATE POLICY "daily_study_logs_delete_own"
  ON public.daily_study_logs
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

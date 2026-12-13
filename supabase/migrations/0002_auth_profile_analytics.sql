-- ============================================================================
-- Incremental Migration: Auth Profile Analytics & Daily Study Logs
-- Run this ONLY if you already ran an earlier version of 0001_initial_schema.sql.
-- Safe & idempotent.
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'daily_card_goal'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'daily_word_goal'
  ) THEN
    ALTER TABLE public.profiles RENAME COLUMN daily_card_goal TO daily_word_goal;
  END IF;
END $$;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS daily_word_goal integer NOT NULL DEFAULT 20,
  ADD COLUMN IF NOT EXISTS current_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS longest_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_study_date date,
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'Asia/Ho_Chi_Minh';

UPDATE public.profiles
SET target_goal = CASE target_goal
  WHEN 'exam_prep' THEN 'IELTS'
  WHEN 'vocabulary' THEN 'Giao tiếp'
  WHEN 'grammar' THEN 'TOEIC'
  ELSE target_goal
END
WHERE target_goal IN ('exam_prep', 'vocabulary', 'grammar');

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_target_goal_check;

ALTER TABLE public.profiles
  ALTER COLUMN target_goal SET DEFAULT 'IELTS',
  ADD CONSTRAINT profiles_target_goal_check
    CHECK (target_goal IN ('IELTS', 'TOEIC', 'Giao tiếp'));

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

CREATE TABLE IF NOT EXISTS public.daily_study_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  study_date date NOT NULL,
  cards_reviewed integer NOT NULL DEFAULT 0 CHECK (cards_reviewed >= 0),
  quizzes_completed integer NOT NULL DEFAULT 0 CHECK (quizzes_completed >= 0),
  avg_score numeric(5,2) NOT NULL DEFAULT 0.00 CHECK (avg_score >= 0 AND avg_score <= 100),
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

ALTER TABLE public.daily_study_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "daily_study_logs_select_own" ON public.daily_study_logs;
CREATE POLICY "daily_study_logs_select_own"
  ON public.daily_study_logs FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_study_logs_insert_own" ON public.daily_study_logs;
CREATE POLICY "daily_study_logs_insert_own"
  ON public.daily_study_logs FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_study_logs_update_own" ON public.daily_study_logs;
CREATE POLICY "daily_study_logs_update_own"
  ON public.daily_study_logs FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_study_logs_delete_own" ON public.daily_study_logs;
CREATE POLICY "daily_study_logs_delete_own"
  ON public.daily_study_logs FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

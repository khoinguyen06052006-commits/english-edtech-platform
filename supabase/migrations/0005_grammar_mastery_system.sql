-- ============================================================================
-- Migration 0005: Grammar Mastery Studio (116 CEFR A1-C2 Topics & Progress)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.grammar_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  cefr_level text NOT NULL
    CHECK (cefr_level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  category text NOT NULL,
  slug text NOT NULL UNIQUE,
  title_en text NOT NULL,
  title_vi text NOT NULL,
  formula text NOT NULL,
  explanation_vi text NOT NULL,
  examples jsonb NOT NULL DEFAULT '[]'::jsonb,
  common_mistakes text NOT NULL DEFAULT '',
  exercises jsonb NOT NULL DEFAULT '[]'::jsonb,
  related_vocab_slugs text[] NOT NULL DEFAULT '{}'::text[],
  position integer NOT NULL DEFAULT 0 CHECK (position >= 0),
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_grammar_topics_level_category
  ON public.grammar_topics (cefr_level, category, position)
  WHERE is_public = true;

CREATE TABLE IF NOT EXISTS public.user_grammar_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_id uuid NOT NULL REFERENCES public.grammar_topics(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started', 'learning', 'mastered')),
  best_score integer NOT NULL DEFAULT 0 CHECK (best_score >= 0 AND best_score <= 100),
  attempts_count integer NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
  last_practiced_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, topic_id)
);

CREATE INDEX IF NOT EXISTS idx_user_grammar_progress_user
  ON public.user_grammar_progress (user_id, status);

-- Enable Row Level Security
ALTER TABLE public.grammar_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_grammar_progress ENABLE ROW LEVEL SECURITY;

-- Public grammar curriculum readable by everyone
DROP POLICY IF EXISTS "grammar_topics_public_read" ON public.grammar_topics;
CREATE POLICY "grammar_topics_public_read"
  ON public.grammar_topics
  FOR SELECT
  USING (is_public = true OR public.is_admin());

DROP POLICY IF EXISTS "grammar_topics_admin_write" ON public.grammar_topics;
CREATE POLICY "grammar_topics_admin_write"
  ON public.grammar_topics
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- User grammar progress: users can strictly read/write their own rows
DROP POLICY IF EXISTS "user_grammar_progress_owner_select" ON public.user_grammar_progress;
CREATE POLICY "user_grammar_progress_owner_select"
  ON public.user_grammar_progress
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_grammar_progress_owner_insert" ON public.user_grammar_progress;
CREATE POLICY "user_grammar_progress_owner_insert"
  ON public.user_grammar_progress
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_grammar_progress_owner_update" ON public.user_grammar_progress;
CREATE POLICY "user_grammar_progress_owner_update"
  ON public.user_grammar_progress
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

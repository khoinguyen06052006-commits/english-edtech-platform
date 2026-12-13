-- ============================================================================
-- Migration 0004: Graded Reading System (A1-C2 Interactive Passages & Progress)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.reading_passages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  title_vi text NOT NULL,
  cefr_level text NOT NULL
    CHECK (cefr_level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  category text NOT NULL
    CHECK (
      category IN (
        'short_story',
        'science_tech',
        'culture_travel',
        'psychology_mindset',
        'business_economics',
        'exam_prep'
      )
    ),
  summary_vi text NOT NULL DEFAULT '',
  estimated_minutes integer NOT NULL DEFAULT 3 CHECK (estimated_minutes >= 1),
  word_count integer NOT NULL DEFAULT 0 CHECK (word_count >= 0),
  paragraphs jsonb NOT NULL DEFAULT '[]'::jsonb,
  vocabulary_notes jsonb NOT NULL DEFAULT '[]'::jsonb,
  grammar_highlights jsonb NOT NULL DEFAULT '[]'::jsonb,
  comprehension_questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reading_passages_level_category
  ON public.reading_passages (cefr_level, category)
  WHERE is_public = true;

CREATE TABLE IF NOT EXISTS public.user_reading_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  passage_id uuid NOT NULL REFERENCES public.reading_passages(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'completed')),
  quiz_score integer CHECK (quiz_score IS NULL OR (quiz_score >= 0 AND quiz_score <= 100)),
  saved_words_count integer NOT NULL DEFAULT 0 CHECK (saved_words_count >= 0),
  completed_at timestamptz,
  UNIQUE (user_id, passage_id)
);

CREATE INDEX IF NOT EXISTS idx_user_reading_progress_user
  ON public.user_reading_progress (user_id, status);

-- Enable Row Level Security
ALTER TABLE public.reading_passages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reading_progress ENABLE ROW LEVEL SECURITY;

-- Public passages readable by everyone (authenticated & anon)
DROP POLICY IF EXISTS "reading_passages_public_read" ON public.reading_passages;
CREATE POLICY "reading_passages_public_read"
  ON public.reading_passages
  FOR SELECT
  USING (is_public = true OR public.is_admin());

DROP POLICY IF EXISTS "reading_passages_admin_write" ON public.reading_passages;
CREATE POLICY "reading_passages_admin_write"
  ON public.reading_passages
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- User reading progress: users can strictly read/write their own rows
DROP POLICY IF EXISTS "user_reading_progress_owner_select" ON public.user_reading_progress;
CREATE POLICY "user_reading_progress_owner_select"
  ON public.user_reading_progress
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_reading_progress_owner_insert" ON public.user_reading_progress;
CREATE POLICY "user_reading_progress_owner_insert"
  ON public.user_reading_progress
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_reading_progress_owner_update" ON public.user_reading_progress;
CREATE POLICY "user_reading_progress_owner_update"
  ON public.user_reading_progress
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_reading_progress_owner_delete" ON public.user_reading_progress;
CREATE POLICY "user_reading_progress_owner_delete"
  ON public.user_reading_progress
  FOR DELETE
  USING (auth.uid() = user_id);

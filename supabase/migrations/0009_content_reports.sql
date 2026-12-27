-- ============================================================================
-- Migration 0009: One-Tap Learning Content Reports (public.content_reports)
-- Allows authenticated learners to flag translation, IPA, POS, answer, or typo
-- issues across flashcards, reading passages, grammar topics, and quizzes.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content_type text NOT NULL
    CHECK (content_type IN ('card', 'reading', 'grammar', 'quiz')),
  content_id text NOT NULL,
  content_label text NOT NULL,
  issue_type text NOT NULL
    CHECK (
      issue_type IN (
        'wrong_translation',
        'wrong_ipa',
        'wrong_pos',
        'wrong_answer',
        'typo',
        'other'
      )
    ),
  note text CHECK (note IS NULL OR char_length(note) <= 500),
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'resolved', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_content_reports_user_created
  ON public.content_reports (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_content_reports_content_lookup
  ON public.content_reports (content_type, content_id);

-- Enable Row Level Security
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

-- Learners can strictly INSERT and SELECT their own reports
DROP POLICY IF EXISTS "content_reports_select_own" ON public.content_reports;
CREATE POLICY "content_reports_select_own"
  ON public.content_reports
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "content_reports_insert_own" ON public.content_reports;
CREATE POLICY "content_reports_insert_own"
  ON public.content_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';

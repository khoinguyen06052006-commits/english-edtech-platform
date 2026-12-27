-- ============================================================================
-- Migration 0010: Comprehensive RLS Security Audit & Hardening
-- Idempotent audit across ALL public tables (migrations 0001 -> 0009):
--   1. Enforces ENABLE ROW LEVEL SECURITY on every user-owned & curriculum table.
--   2. Scopes all user-owned table policies strictly to `TO authenticated`
--      with `auth.uid() = user_id` (or `auth.uid() = id` for profiles).
--   3. Adds missing owner DELETE policies (`user_grammar_progress`, `user_quest_state`)
--      so reset/cleanup flows work cleanly without bypassing RLS.
--   4. Locks core system curriculum records (`decks` where created_by IS NULL,
--      `cards` in system decks, `reading_passages`, `grammar_topics`, `quizzes`,
--      `questions`) so regular users can READ but NEVER modify or delete them,
--      while preserving owner full CRUD on personal user-created decks & cards.
--   5. Keeps `content_reports` strictly INSERT + SELECT own for learners,
--      plus admin moderation access.
-- Safe to run repeatedly (`IF to_regclass(...) IS NOT NULL` guards).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. public.profiles (1-1 with auth.users; prevent role escalation)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.profiles') IS NOT NULL THEN
    ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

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
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 2. public.user_card_progress (SM-2 + FSRS progress, strictly owner-only)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.user_card_progress') IS NOT NULL THEN
    ALTER TABLE public.user_card_progress ENABLE ROW LEVEL SECURITY;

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
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 3. public.daily_study_logs (strictly owner-only)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.daily_study_logs') IS NOT NULL THEN
    ALTER TABLE public.daily_study_logs ENABLE ROW LEVEL SECURITY;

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
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 4. public.quiz_attempts (strictly owner or admin)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.quiz_attempts') IS NOT NULL THEN
    ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;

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
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 5. public.user_reading_progress (strictly authenticated owner-only)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.user_reading_progress') IS NOT NULL THEN
    ALTER TABLE public.user_reading_progress ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "user_reading_progress_owner_select" ON public.user_reading_progress;
    CREATE POLICY "user_reading_progress_owner_select"
      ON public.user_reading_progress
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);

    DROP POLICY IF EXISTS "user_reading_progress_owner_insert" ON public.user_reading_progress;
    CREATE POLICY "user_reading_progress_owner_insert"
      ON public.user_reading_progress
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "user_reading_progress_owner_update" ON public.user_reading_progress;
    CREATE POLICY "user_reading_progress_owner_update"
      ON public.user_reading_progress
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "user_reading_progress_owner_delete" ON public.user_reading_progress;
    CREATE POLICY "user_reading_progress_owner_delete"
      ON public.user_reading_progress
      FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 6. public.user_grammar_progress (authenticated owner-only + missing DELETE)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.user_grammar_progress') IS NOT NULL THEN
    ALTER TABLE public.user_grammar_progress ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "user_grammar_progress_owner_select" ON public.user_grammar_progress;
    CREATE POLICY "user_grammar_progress_owner_select"
      ON public.user_grammar_progress
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);

    DROP POLICY IF EXISTS "user_grammar_progress_owner_insert" ON public.user_grammar_progress;
    CREATE POLICY "user_grammar_progress_owner_insert"
      ON public.user_grammar_progress
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "user_grammar_progress_owner_update" ON public.user_grammar_progress;
    CREATE POLICY "user_grammar_progress_owner_update"
      ON public.user_grammar_progress
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "user_grammar_progress_owner_delete" ON public.user_grammar_progress;
    CREATE POLICY "user_grammar_progress_owner_delete"
      ON public.user_grammar_progress
      FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 7. public.journal_entries (strictly authenticated owner-only)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.journal_entries') IS NOT NULL THEN
    ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can view own journal entries" ON public.journal_entries;
    CREATE POLICY "Users can view own journal entries"
      ON public.journal_entries
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can insert own journal entries" ON public.journal_entries;
    CREATE POLICY "Users can insert own journal entries"
      ON public.journal_entries
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can update own journal entries" ON public.journal_entries;
    CREATE POLICY "Users can update own journal entries"
      ON public.journal_entries
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can delete own journal entries" ON public.journal_entries;
    CREATE POLICY "Users can delete own journal entries"
      ON public.journal_entries
      FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 8. public.user_quest_state (authenticated owner-only + missing DELETE)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.user_quest_state') IS NOT NULL THEN
    ALTER TABLE public.user_quest_state ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can view own quest state" ON public.user_quest_state;
    CREATE POLICY "Users can view own quest state"
      ON public.user_quest_state
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can insert own quest state" ON public.user_quest_state;
    CREATE POLICY "Users can insert own quest state"
      ON public.user_quest_state
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can update own quest state" ON public.user_quest_state;
    CREATE POLICY "Users can update own quest state"
      ON public.user_quest_state
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can delete own quest state" ON public.user_quest_state;
    CREATE POLICY "Users can delete own quest state"
      ON public.user_quest_state
      FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 9. public.time_capsules (strictly authenticated owner-only)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.time_capsules') IS NOT NULL THEN
    ALTER TABLE public.time_capsules ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "time_capsules_select_own" ON public.time_capsules;
    CREATE POLICY "time_capsules_select_own"
      ON public.time_capsules
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);

    DROP POLICY IF EXISTS "time_capsules_insert_own" ON public.time_capsules;
    CREATE POLICY "time_capsules_insert_own"
      ON public.time_capsules
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "time_capsules_update_own" ON public.time_capsules;
    CREATE POLICY "time_capsules_update_own"
      ON public.time_capsules
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "time_capsules_delete_own" ON public.time_capsules;
    CREATE POLICY "time_capsules_delete_own"
      ON public.time_capsules
      FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 10. public.content_reports (learners: INSERT + SELECT own; admins: ALL)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.content_reports') IS NOT NULL THEN
    ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "content_reports_select_own" ON public.content_reports;
    CREATE POLICY "content_reports_select_own"
      ON public.content_reports
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id OR public.is_admin());

    DROP POLICY IF EXISTS "content_reports_insert_own" ON public.content_reports;
    CREATE POLICY "content_reports_insert_own"
      ON public.content_reports
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "content_reports_admin_update" ON public.content_reports;
    CREATE POLICY "content_reports_admin_update"
      ON public.content_reports
      FOR UPDATE
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());

    DROP POLICY IF EXISTS "content_reports_admin_delete" ON public.content_reports;
    CREATE POLICY "content_reports_admin_delete"
      ON public.content_reports
      FOR DELETE
      TO authenticated
      USING (public.is_admin());
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 11. Core System Curriculum Tables
--     Regular users may READ public content & manage ONLY their own decks/cards.
--     System-owned records (`created_by IS NULL` / `reading_passages` /
--     `grammar_topics` / `quizzes` / `questions`) are strictly read-only for
--     non-admin users.
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  -- 11.1 decks
  IF to_regclass('public.decks') IS NOT NULL THEN
    ALTER TABLE public.decks ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "decks_select_public_or_owner" ON public.decks;
    CREATE POLICY "decks_select_public_or_owner"
      ON public.decks
      FOR SELECT
      TO anon, authenticated
      USING (
        is_public = true
        OR (created_by IS NOT NULL AND auth.uid() = created_by)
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
        OR (created_by IS NOT NULL AND auth.uid() = created_by)
      );

    DROP POLICY IF EXISTS "decks_update_own_or_admin" ON public.decks;
    CREATE POLICY "decks_update_own_or_admin"
      ON public.decks
      FOR UPDATE
      TO authenticated
      USING (
        public.is_admin()
        OR (created_by IS NOT NULL AND auth.uid() = created_by)
      )
      WITH CHECK (
        public.is_admin()
        OR (created_by IS NOT NULL AND auth.uid() = created_by)
      );

    DROP POLICY IF EXISTS "decks_delete_own_or_admin" ON public.decks;
    CREATE POLICY "decks_delete_own_or_admin"
      ON public.decks
      FOR DELETE
      TO authenticated
      USING (
        public.is_admin()
        OR (created_by IS NOT NULL AND auth.uid() = created_by)
      );
  END IF;

  -- 11.2 cards
  IF to_regclass('public.cards') IS NOT NULL THEN
    ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;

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
            AND (
              d.is_public = true
              OR (d.created_by IS NOT NULL AND d.created_by = auth.uid())
              OR public.is_admin()
            )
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
            AND (
              public.is_admin()
              OR (d.created_by IS NOT NULL AND d.created_by = auth.uid())
            )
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
            AND (
              public.is_admin()
              OR (d.created_by IS NOT NULL AND d.created_by = auth.uid())
            )
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.decks d
          WHERE d.id = cards.deck_id
            AND (
              public.is_admin()
              OR (d.created_by IS NOT NULL AND d.created_by = auth.uid())
            )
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
            AND (
              public.is_admin()
              OR (d.created_by IS NOT NULL AND d.created_by = auth.uid())
            )
        )
      );
  END IF;

  -- 11.3 reading_passages (read-only for learners; admin-only writes)
  IF to_regclass('public.reading_passages') IS NOT NULL THEN
    ALTER TABLE public.reading_passages ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "reading_passages_public_read" ON public.reading_passages;
    CREATE POLICY "reading_passages_public_read"
      ON public.reading_passages
      FOR SELECT
      TO anon, authenticated
      USING (is_public = true OR public.is_admin());

    DROP POLICY IF EXISTS "reading_passages_admin_write" ON public.reading_passages;
    DROP POLICY IF EXISTS "reading_passages_admin_insert" ON public.reading_passages;
    CREATE POLICY "reading_passages_admin_insert"
      ON public.reading_passages
      FOR INSERT
      TO authenticated
      WITH CHECK (public.is_admin());

    DROP POLICY IF EXISTS "reading_passages_admin_update" ON public.reading_passages;
    CREATE POLICY "reading_passages_admin_update"
      ON public.reading_passages
      FOR UPDATE
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());

    DROP POLICY IF EXISTS "reading_passages_admin_delete" ON public.reading_passages;
    CREATE POLICY "reading_passages_admin_delete"
      ON public.reading_passages
      FOR DELETE
      TO authenticated
      USING (public.is_admin());
  END IF;

  -- 11.4 grammar_topics (read-only for learners; admin-only writes)
  IF to_regclass('public.grammar_topics') IS NOT NULL THEN
    ALTER TABLE public.grammar_topics ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "grammar_topics_public_read" ON public.grammar_topics;
    CREATE POLICY "grammar_topics_public_read"
      ON public.grammar_topics
      FOR SELECT
      TO anon, authenticated
      USING (is_public = true OR public.is_admin());

    DROP POLICY IF EXISTS "grammar_topics_admin_write" ON public.grammar_topics;
    DROP POLICY IF EXISTS "grammar_topics_admin_insert" ON public.grammar_topics;
    CREATE POLICY "grammar_topics_admin_insert"
      ON public.grammar_topics
      FOR INSERT
      TO authenticated
      WITH CHECK (public.is_admin());

    DROP POLICY IF EXISTS "grammar_topics_admin_update" ON public.grammar_topics;
    CREATE POLICY "grammar_topics_admin_update"
      ON public.grammar_topics
      FOR UPDATE
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());

    DROP POLICY IF EXISTS "grammar_topics_admin_delete" ON public.grammar_topics;
    CREATE POLICY "grammar_topics_admin_delete"
      ON public.grammar_topics
      FOR DELETE
      TO authenticated
      USING (public.is_admin());
  END IF;

  -- 11.5 quizzes (read-only published for learners; admin-only writes)
  IF to_regclass('public.quizzes') IS NOT NULL THEN
    ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;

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
  END IF;

  -- 11.6 questions (read-only published for learners; admin-only writes)
  IF to_regclass('public.questions') IS NOT NULL THEN
    ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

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
  END IF;
END $$;

-- Reload PostgREST schema cache so policy changes take effect immediately
NOTIFY pgrst, 'reload schema';

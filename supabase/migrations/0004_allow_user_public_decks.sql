-- ============================================================================
-- 0004_allow_user_public_decks.sql
-- Allows authenticated learners to create and update their own decks
-- with either is_public = true or is_public = false.
-- ============================================================================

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

-- Migration 0007: FSRS Scheduler Columns & Offline Last-Write-Wins Sync Support
-- Safe additive migration: all new columns are nullable or have safe defaults so
-- existing SM-2 user_card_progress rows remain 100% intact.

ALTER TABLE public.user_card_progress
  ADD COLUMN IF NOT EXISTS scheduler_mode text DEFAULT 'sm2'
    CHECK (scheduler_mode IN ('sm2', 'fsrs')),
  ADD COLUMN IF NOT EXISTS fsrs_stability double precision,
  ADD COLUMN IF NOT EXISTS fsrs_difficulty double precision,
  ADD COLUMN IF NOT EXISTS fsrs_elapsed_days integer,
  ADD COLUMN IF NOT EXISTS fsrs_scheduled_days integer,
  ADD COLUMN IF NOT EXISTS fsrs_lapses integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fsrs_state smallint DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fsrs_last_review timestamptz,
  ADD COLUMN IF NOT EXISTS client_updated_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_user_card_progress_client_sync
  ON public.user_card_progress (user_id, client_updated_at DESC);

NOTIFY pgrst, 'reload schema';

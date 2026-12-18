-- Migration 0006: Short Writing Journal (journal_entries) with strict owner-only RLS
-- Supports daily 3-5 sentence English writing practice using personalized target words

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  prompt_date date not null default current_date,
  cefr_level text not null default 'B1' check (cefr_level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  prompt_text text not null,
  target_words text[] not null default '{}',
  content text not null,
  matched_words text[] not null default '{}',
  word_count integer not null default 0 check (word_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_journal_entries_user_created
  on public.journal_entries (user_id, created_at desc);

create index if not exists idx_journal_entries_user_date
  on public.journal_entries (user_id, prompt_date desc);

alter table public.journal_entries enable row level security;

drop policy if exists "Users can view own journal entries" on public.journal_entries;
create policy "Users can view own journal entries"
  on public.journal_entries
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own journal entries" on public.journal_entries;
create policy "Users can insert own journal entries"
  on public.journal_entries
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own journal entries" on public.journal_entries;
create policy "Users can update own journal entries"
  on public.journal_entries
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own journal entries" on public.journal_entries;
create policy "Users can delete own journal entries"
  on public.journal_entries
  for delete
  using (auth.uid() = user_id);

-- Daily Quests, Lucky Chest rewards & Streak Freeze tickets (0..3)
create table if not exists public.user_quest_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  quest_date date not null default current_date,
  quests_progress jsonb not null default '{}'::jsonb,
  chest_claimed_date date,
  streak_freeze_tickets integer not null default 0 check (streak_freeze_tickets >= 0 and streak_freeze_tickets <= 3),
  unlocked_rewards text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.user_quest_state enable row level security;

drop policy if exists "Users can view own quest state" on public.user_quest_state;
create policy "Users can view own quest state"
  on public.user_quest_state
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own quest state" on public.user_quest_state;
create policy "Users can insert own quest state"
  on public.user_quest_state
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own quest state" on public.user_quest_state;
create policy "Users can update own quest state"
  on public.user_quest_state
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Package O: Time Capsule Letters (Bức Thư Gửi Tương Lai)
create table if not exists public.time_capsules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null,
  seal_color text not null default 'aurora'
    check (seal_color in ('crimson', 'aurora', 'antique', 'midnight')),
  created_at timestamptz not null default now(),
  unlock_at timestamptz not null,
  opened_at timestamptz,
  snapshot_stats jsonb not null default '{}'::jsonb
);

create index if not exists idx_time_capsules_user_unlock
  on public.time_capsules (user_id, unlock_at desc);

alter table public.time_capsules enable row level security;

drop policy if exists "time_capsules_select_own" on public.time_capsules;
create policy "time_capsules_select_own"
  on public.time_capsules
  for select
  using (auth.uid() = user_id);

drop policy if exists "time_capsules_insert_own" on public.time_capsules;
create policy "time_capsules_insert_own"
  on public.time_capsules
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "time_capsules_update_own" on public.time_capsules;
create policy "time_capsules_update_own"
  on public.time_capsules
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "time_capsules_delete_own" on public.time_capsules;
create policy "time_capsules_delete_own"
  on public.time_capsules
  for delete
  using (auth.uid() = user_id);

NOTIFY pgrst, 'reload schema';

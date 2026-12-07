-- ElecCalc Studio: per-user favorites and calculation history.
-- Apply with the Supabase SQL editor or CLI. Then set
-- VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for the static app.

create table if not exists public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  calculator_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, calculator_id)
);

create table if not exists public.history_entries (
  user_id uuid not null references auth.users (id) on delete cascade,
  client_id text not null,
  calculator_id text not null,
  inputs jsonb not null,
  results jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, client_id)
);

create index if not exists history_entries_user_created_idx
  on public.history_entries (user_id, created_at desc);

alter table public.favorites enable row level security;
alter table public.history_entries enable row level security;

create policy "favorites_select_own"
  on public.favorites for select to authenticated
  using (auth.uid() = user_id);

create policy "favorites_insert_own"
  on public.favorites for insert to authenticated
  with check (auth.uid() = user_id);

create policy "favorites_delete_own"
  on public.favorites for delete to authenticated
  using (auth.uid() = user_id);

create policy "history_select_own"
  on public.history_entries for select to authenticated
  using (auth.uid() = user_id);

create policy "history_insert_own"
  on public.history_entries for insert to authenticated
  with check (auth.uid() = user_id);

create policy "history_delete_own"
  on public.history_entries for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, delete on public.favorites to authenticated;
grant select, insert, delete on public.history_entries to authenticated;

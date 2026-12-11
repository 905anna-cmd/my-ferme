-- Run this file in Supabase Dashboard > SQL Editor.
-- Each signed-in player can read and update only their own saved farm.
create table if not exists public.player_farms (
  user_id uuid primary key references auth.users(id) on delete cascade,
  farm_state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.player_farms enable row level security;

drop policy if exists "Players can read their own farm" on public.player_farms;
create policy "Players can read their own farm"
  on public.player_farms for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Players can insert their own farm" on public.player_farms;
create policy "Players can insert their own farm"
  on public.player_farms for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Players can update their own farm" on public.player_farms;
create policy "Players can update their own farm"
  on public.player_farms for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.player_farms to authenticated;
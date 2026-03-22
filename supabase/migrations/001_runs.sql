-- Run sessions for Takahia
-- Run this in Supabase SQL Editor or via supabase db push

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  duration_seconds integer not null check (duration_seconds >= 0),
  distance_meters numeric not null check (distance_meters >= 0),
  average_pace_seconds_per_km numeric,
  elevation_gain_meters numeric not null default 0 check (elevation_gain_meters >= 0),
  average_cadence numeric,
  route jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists runs_user_started_idx on public.runs (user_id, started_at desc);

alter table public.runs enable row level security;

create policy "Users select own runs"
  on public.runs for select
  using (auth.uid() = user_id);

create policy "Users insert own runs"
  on public.runs for insert
  with check (auth.uid() = user_id);

create policy "Users update own runs"
  on public.runs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users delete own runs"
  on public.runs for delete
  using (auth.uid() = user_id);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists runs_updated_at on public.runs;
create trigger runs_updated_at
  before update on public.runs
  for each row execute procedure public.set_updated_at();

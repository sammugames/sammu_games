-- SammuVerse Supabase schema
-- Run in Supabase Dashboard > SQL Editor after creating the project.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  username text not null unique check (char_length(username) between 3 and 20),
  avatar text not null default '🥷',
  created_at timestamptz not null default now()
);
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  room_id text not null default 'global' check (char_length(room_id) between 1 and 80),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  username text not null check (char_length(username) between 1 and 20),
  body text not null check (char_length(body) between 1 and 1200),
  created_at timestamptz not null default now()
);
create index if not exists messages_room_created_idx on public.messages(room_id, created_at desc);
alter table public.profiles enable row level security;
alter table public.messages enable row level security;
drop policy if exists "Profiles are visible to signed-in players" on public.profiles;
create policy "Profiles are visible to signed-in players" on public.profiles for select to authenticated using (true);
drop policy if exists "Players can create their own profile" on public.profiles;
create policy "Players can create their own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Players can update their own profile" on public.profiles;
create policy "Players can update their own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "Signed-in players can read room messages" on public.messages;
create policy "Signed-in players can read room messages" on public.messages for select to authenticated using (true);
drop policy if exists "Players can post as themselves" on public.messages;
create policy "Players can post as themselves" on public.messages for insert to authenticated with check (auth.uid() = user_id);

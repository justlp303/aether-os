-- Aether OS Supabase backend schema (run in Supabase SQL Editor).
-- Safe to re-run: policies/triggers are dropped and recreated.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username = lower(username) and username ~ '^[a-z0-9_]{3,24}$'),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "Authenticated users can find usernames" on public.profiles;
create policy "Authenticated users can find usernames" on public.profiles for select to authenticated using (true);
drop policy if exists "Profile owner updates profile" on public.profiles;
create policy "Profile owner updates profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.aether_create_profile()
returns trigger language plpgsql security definer set search_path = public
as $$
declare requested_username text;
begin
  requested_username := lower(coalesce(new.raw_user_meta_data->>'username', ''));
  if requested_username !~ '^[a-z0-9_]{3,24}$' then
    requested_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 16);
  end if;
  insert into public.profiles(id, username) values (new.id, requested_username)
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists aether_auth_user_profile on auth.users;
create trigger aether_auth_user_profile after insert on auth.users
for each row execute function public.aether_create_profile();

create table if not exists public.app_state (
  owner_id uuid not null references auth.users(id) on delete cascade,
  app_key text not null check (app_key in ('notes','tasks','settings')),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner_id, app_key)
);
alter table public.app_state enable row level security;
drop policy if exists "Users manage their own app state" on public.app_state;
create policy "Users manage their own app state" on public.app_state for all to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create table if not exists public.user_files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  storage_path text not null unique,
  content_type text,
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  created_at timestamptz not null default now()
);
alter table public.user_files enable row level security;
drop policy if exists "File owners manage metadata" on public.user_files;
create policy "File owners manage metadata" on public.user_files for all to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '' check (char_length(description) <= 3000),
  storage_path text not null unique,
  visibility text not null default 'private' check (visibility in ('public','private')),
  created_at timestamptz not null default now()
);
alter table public.videos enable row level security;
drop policy if exists "Public videos or owner's videos" on public.videos;
create policy "Public videos or owner's videos" on public.videos for select to authenticated
using (visibility = 'public' or owner_id = auth.uid());
drop policy if exists "Owners create videos" on public.videos;
create policy "Owners create videos" on public.videos for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "Owners update videos" on public.videos;
create policy "Owners update videos" on public.videos for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Owners delete videos" on public.videos;
create policy "Owners delete videos" on public.videos for delete to authenticated using (owner_id = auth.uid());

create table if not exists public.mail_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  subject text not null default '' check (char_length(subject) <= 200),
  body text not null default '' check (char_length(body) <= 20000),
  created_at timestamptz not null default now()
);
alter table public.mail_messages enable row level security;
drop policy if exists "Mail visible only to sender and recipient" on public.mail_messages;
create policy "Mail visible only to sender and recipient" on public.mail_messages for select to authenticated
using (sender_id = auth.uid() or recipient_id = auth.uid());
drop policy if exists "Users send mail as themselves" on public.mail_messages;
create policy "Users send mail as themselves" on public.mail_messages for insert to authenticated
with check (sender_id = auth.uid() and recipient_id <> auth.uid());
drop policy if exists "Recipients delete received mail" on public.mail_messages;
create policy "Recipients delete received mail" on public.mail_messages for delete to authenticated
using (recipient_id = auth.uid());

-- Private Storage buckets. Public video delivery can be implemented with controlled
-- signed URLs; never make user-file storage public.
insert into storage.buckets (id, name, public, file_size_limit)
values ('aether-files', 'aether-files', false, 52428800),
       ('aether-videos', 'aether-videos', false, 209715200)
on conflict (id) do update set public = false;

drop policy if exists "Aether users upload to own folder" on storage.objects;
create policy "Aether users upload to own folder" on storage.objects for insert to authenticated
with check (bucket_id in ('aether-files','aether-videos') and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Aether users read own uploads" on storage.objects;
create policy "Aether users read own uploads" on storage.objects for select to authenticated
using (bucket_id in ('aether-files','aether-videos') and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Aether users update own uploads" on storage.objects;
create policy "Aether users update own uploads" on storage.objects for update to authenticated
using (bucket_id in ('aether-files','aether-videos') and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id in ('aether-files','aether-videos') and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Aether users delete own uploads" on storage.objects;
create policy "Aether users delete own uploads" on storage.objects for delete to authenticated
using (bucket_id in ('aether-files','aether-videos') and (storage.foldername(name))[1] = auth.uid()::text);

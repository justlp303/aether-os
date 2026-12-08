-- Aether OS initial Supabase schema.
-- Run in Supabase SQL Editor only after creating your own project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username = lower(username) and username ~ '^[a-z0-9_]{3,24}$'),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "Profiles readable by signed-in users" on public.profiles for select to authenticated using (true);
create policy "Users insert own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Users update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create table if not exists public.user_files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  content_type text,
  size_bytes bigint not null default 0,
  created_at timestamptz not null default now()
);
alter table public.user_files enable row level security;
create policy "Files private to owner" on public.user_files for select to authenticated using (owner_id = auth.uid());
create policy "Owner adds file records" on public.user_files for insert to authenticated with check (owner_id = auth.uid());
create policy "Owner deletes file records" on public.user_files for delete to authenticated using (owner_id = auth.uid());

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  storage_path text not null,
  visibility text not null default 'public' check (visibility in ('public','private')),
  created_at timestamptz not null default now()
);
alter table public.videos enable row level security;
create policy "Public videos and owner's private videos are visible" on public.videos for select to authenticated using (visibility = 'public' or owner_id = auth.uid());
create policy "Signed in users publish as themselves" on public.videos for insert to authenticated with check (owner_id = auth.uid());
create policy "Owners manage their videos" on public.videos for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Owners delete their videos" on public.videos for delete to authenticated using (owner_id = auth.uid());

create table if not exists public.mail_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  subject text not null default '',
  body text not null default '',
  created_at timestamptz not null default now()
);
alter table public.mail_messages enable row level security;
create policy "Only sender or recipient can read mail" on public.mail_messages for select to authenticated using (sender_id = auth.uid() or recipient_id = auth.uid());
create policy "Sender sends as self" on public.mail_messages for insert to authenticated with check (sender_id = auth.uid());
create policy "Recipient may delete received mail" on public.mail_messages for delete to authenticated using (recipient_id = auth.uid());

-- Storage buckets and object policies should be configured in Supabase Storage
-- dashboard; keep user uploads private by default and validate file size/type.

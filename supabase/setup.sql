-- ============================================================
-- College Online Grievance System (COGS) — Supabase SQL Setup
-- Run this in the Supabase SQL Editor
-- ============================================================

-- 1. PROFILES TABLE
-- Stores user metadata; auto-linked to auth.users
create table if not exists public.profiles (
  id          uuid references auth.users on delete cascade primary key,
  full_name   text,
  roll_number text,
  role        text default 'student' check (role in ('student', 'admin')),
  created_at  timestamptz default now()
);

-- 2. GRIEVANCES TABLE
create table if not exists public.grievances (
  id              uuid default gen_random_uuid() primary key,
  created_at      timestamptz default now(),
  title           text not null,
  description     text not null,
  category        text not null check (category in ('Academic', 'Hostel', 'Infrastructure')),
  status          text default 'Pending' check (status in ('Pending', 'In-Progress', 'Resolved')),
  student_id      uuid references public.profiles(id) on delete cascade not null,
  attachment_url  text
);

-- ============================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS on both tables
alter table public.profiles  enable row level security;
alter table public.grievances enable row level security;

-- PROFILES policies
create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- GRIEVANCES policies — Students
create policy "Students can insert their own grievances"
  on public.grievances for insert
  with check (auth.uid() = student_id);

create policy "Students can view their own grievances"
  on public.grievances for select
  using (
    auth.uid() = student_id
    or exists (
      select 1 from public.profiles where id = auth.uid() and role = 'admin'
    )
  );

-- GRIEVANCES policies — Admins
create policy "Admins can update any grievance"
  on public.grievances for update
  using (
    exists (
      select 1 from public.profiles where id = auth.uid() and role = 'admin'
    )
  );

-- ============================================================
-- 4. AUTO-CREATE PROFILE ON SIGNUP (trigger)
-- ============================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  );
  return new;
end;
$$ language plpgsql security definer;

-- Drop trigger if it already exists, then create
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- 5. STORAGE BUCKET for attachments
-- ============================================================
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', true)
on conflict (id) do nothing;

-- Allow authenticated users to upload to their own folder
create policy "Authenticated users can upload attachments"
  on storage.objects for insert
  with check (
    bucket_id = 'attachments'
    and auth.role() = 'authenticated'
  );

-- Allow public read access to attachments
create policy "Public can view attachments"
  on storage.objects for select
  using (bucket_id = 'attachments');

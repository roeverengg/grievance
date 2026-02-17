-- ============================================================
-- COGS — Migration: Multi-Role Support
-- Run this AFTER the initial setup.sql
-- ============================================================

-- 1. EXPAND ROLE OPTIONS on profiles table
-- Drop the old constraint and add the new one
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('student', 'admin', 'principal', 'grievance_team'));

-- ============================================================
-- 2. UPDATED RLS POLICIES
-- ============================================================

-- Allow admin to view ALL profiles (for user management)
create policy "Admins can view all profiles"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles where id = auth.uid() and role = 'admin'
    )
  );

-- Allow admin to update ANY profile (for role changes)
create policy "Admins can update any profile"
  on public.profiles for update
  using (
    exists (
      select 1 from public.profiles where id = auth.uid() and role = 'admin'
    )
  );

-- Drop the old combined SELECT policy on grievances and recreate
-- to include principal and grievance_team roles
drop policy if exists "Students can view their own grievances" on public.grievances;

create policy "Users can view grievances based on role"
  on public.grievances for select
  using (
    auth.uid() = student_id
    or exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'principal', 'grievance_team')
    )
  );

-- Drop the old admin-only UPDATE policy and recreate for grievance_team too
drop policy if exists "Admins can update any grievance" on public.grievances;

create policy "Grievance team and admins can update grievances"
  on public.grievances for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'grievance_team')
    )
  );

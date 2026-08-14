-- Applied to Supabase project eiyucpaleufqufecsata.
-- Passwords, email verification codes, phone OTPs and sessions are managed by Supabase Auth.
-- This checked-in copy mirrors the applied schema for reproducible deployments.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  phone_verified boolean not null default false,
  headline text not null default '',
  city text not null default '',
  role text not null default 'jobseeker' check (role in ('jobseeker','employer','admin')),
  status text not null default 'active' check (status in ('active','suspended','pending')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  company text not null,
  location text not null,
  work_mode text not null default 'On-site' check (work_mode in ('On-site','Hybrid','Remote')),
  employment_type text not null default 'Full-time',
  salary_min integer,
  salary_max integer,
  description text not null,
  skills text[] not null default '{}',
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_jobs (
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  status text not null default 'submitted'
    check (status in ('submitted','reviewing','shortlisted','rejected','withdrawn','hired')),
  cover_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, job_id)
);

alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.applications enable row level security;

create unique index if not exists profiles_phone_unique
  on public.profiles(phone) where phone is not null and phone <> '';
create index if not exists applications_job_id_idx on public.applications(job_id);
create index if not exists jobs_created_by_idx on public.jobs(created_by);
create index if not exists saved_jobs_job_id_idx on public.saved_jobs(job_id);

create or replace function public.set_updated_at()
returns trigger language plpgsql security invoker set search_path = ''
as $$ begin new.updated_at = now(); return new; end; $$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists jobs_set_updated_at on public.jobs;
create trigger jobs_set_updated_at before update on public.jobs
for each row execute function public.set_updated_at();

drop trigger if exists applications_set_updated_at on public.applications;
create trigger applications_set_updated_at before update on public.applications
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone, phone_verified)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(coalesce(new.phone, new.raw_user_meta_data ->> 'phone', ''), ''),
    new.phone_confirmed_at is not null
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.sync_phone_verification()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles
  set phone = nullif(coalesce(new.phone, phone), ''),
      phone_verified = new.phone_confirmed_at is not null
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_phone_updated on auth.users;
create trigger on_auth_user_phone_updated
after update of phone, phone_confirmed_at on auth.users
for each row execute function public.sync_phone_verification();

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.sync_phone_verification() from public, anon, authenticated;
grant execute on function public.handle_new_user() to supabase_auth_admin;
grant execute on function public.sync_phone_verification() to supabase_auth_admin;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

drop policy if exists "jobs_public_read_active" on public.jobs;
create policy "jobs_public_read_active" on public.jobs
for select to anon, authenticated using (is_active = true);

drop policy if exists "jobs_employer_insert" on public.jobs;
create policy "jobs_employer_insert" on public.jobs
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('employer','admin')
      and p.status = 'active'
  )
);

drop policy if exists "jobs_owner_update" on public.jobs;
create policy "jobs_owner_update" on public.jobs
for update to authenticated
using (
  created_by = (select auth.uid())
  or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
)
with check (
  created_by = (select auth.uid())
  or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
);

drop policy if exists "saved_jobs_own_all" on public.saved_jobs;
create policy "saved_jobs_own_all" on public.saved_jobs
for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "applications_select_own" on public.applications;
create policy "applications_select_own" on public.applications
for select to authenticated
using (
  (select auth.uid()) = user_id
  or exists (
    select 1 from public.jobs j
    where j.id = applications.job_id
      and j.created_by = (select auth.uid())
  )
);

drop policy if exists "applications_insert_own" on public.applications;
create policy "applications_insert_own" on public.applications
for insert to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "applications_update_own" on public.applications;
create policy "applications_update_own" on public.applications
for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

grant usage on schema public to anon, authenticated;
grant select on public.jobs to anon, authenticated;
grant select, insert, delete on public.saved_jobs to authenticated;
grant select, insert, update on public.applications to authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, headline, city) on public.profiles to authenticated;

insert into public.jobs
  (title, company, location, work_mode, employment_type, salary_min, salary_max, description, skills)
select seed.*
from (
  values
    ('Senior Frontend Engineer','TechNova Labs','Bengaluru, Karnataka','Hybrid','Full-time',2200000,3200000,'Build accessible, high-performance interfaces for enterprise teams.',array['React','TypeScript','Accessibility']),
    ('Data Analyst','FinEdge','Mumbai, Maharashtra','On-site','Full-time',800000,1200000,'Turn product and finance data into clear decisions and trusted reporting.',array['SQL','Power BI','Python']),
    ('Product Designer','GreenCart','Gurugram, Haryana','Hybrid','Full-time',1500000,2200000,'Design end-to-end shopping experiences grounded in customer research.',array['Figma','Research','Design systems']),
    ('Software Engineering Intern','CarePlus Health','Hyderabad, Telangana','On-site','Internship',360000,540000,'Work with mentors to ship reliable healthcare product features.',array['JavaScript','APIs','Testing']),
    ('Customer Support Specialist','BrightDesk','Remote','Remote','Full-time',450000,650000,'Help customers solve problems with empathy and clear communication.',array['Customer service','CRM','Communication']),
    ('Digital Marketing Executive','Northstar Media','Pune, Maharashtra','Hybrid','Full-time',500000,750000,'Plan and measure campaigns across search, social, and lifecycle channels.',array['SEO','Google Ads','Analytics'])
) as seed(title, company, location, work_mode, employment_type, salary_min, salary_max, description, skills)
where not exists (select 1 from public.jobs);

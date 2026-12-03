-- ============================================================
--  JUSTPS — upgrade v2 (applications, contact, member directory)
--  Run once in the Supabase SQL editor, AFTER schema.sql and
--  schema_admin.sql. Safe to re-run.
-- ============================================================

-- ---- members: full application fields -----------------------
alter table public.members add column if not exists student_id     text;
alter table public.members add column if not exists experience     text;
alter table public.members add column if not exists blood_group    text;
alter table public.members add column if not exists facebook       text;
alter table public.members add column if not exists motivation     text;
alter table public.members add column if not exists payment_method text;
alter table public.members add column if not exists payment_ref    text;

-- ---- members: tighten who may insert what -------------------
-- The public may only submit *pending* applications; admins may insert anything.
drop policy if exists "public insert members" on public.members;
drop policy if exists "anyone apply"          on public.members;
create policy "anyone apply" on public.members
  for insert with check (status = 'pending');

drop policy if exists "admin insert members" on public.members;
create policy "admin insert members" on public.members
  for insert with check (public.is_admin());

-- ---- public member directory (safe columns only) -------------
-- Phone, email, blood group, payment details stay admin-only.
create or replace view public.member_directory as
  select id, full_name, department, role, photo_url, experience, approved_at
  from public.members
  where status = 'approved';
grant select on public.member_directory to anon, authenticated;

-- ---- contact messages ----------------------------------------
create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  subject    text,
  message    text not null,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;

drop policy if exists "anyone contact"       on public.contact_messages;
create policy "anyone contact" on public.contact_messages
  for insert with check (is_read = false);

drop policy if exists "admin manage contact" on public.contact_messages;
create policy "admin manage contact" on public.contact_messages
  for all using (public.is_admin()) with check (public.is_admin());

-- ---- contact / social / membership settings + home numbers ---
alter table public.site_settings add column if not exists contact jsonb not null default '{}'::jsonb;
alter table public.site_settings add column if not exists stats   jsonb not null default '{}'::jsonb;

-- ---- achievements --------------------------------------------
create table if not exists public.achievements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,          -- e.g. "National Photography Contest 2025"
  award       text,                   -- e.g. "1st Prize", "Honourable Mention"
  winner      text,                   -- member / team name
  organizer   text,                   -- who ran the contest
  year        text,
  description text,
  image_url   text,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);
alter table public.achievements enable row level security;
drop policy if exists "achievements read"  on public.achievements;
drop policy if exists "achievements write" on public.achievements;
create policy "achievements read"  on public.achievements for select using (true);
create policy "achievements write" on public.achievements for all
  using (public.is_admin()) with check (public.is_admin());

notify pgrst, 'reload schema';

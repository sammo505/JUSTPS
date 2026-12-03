-- ============================================================
--  JUSTPS — Supabase schema (run in Supabase SQL editor)
--  Jashore University of Science & Technology Photographic Society
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- ADMINS (email allow-list) ----------
create table if not exists public.admins (
  id          uuid primary key default gen_random_uuid(),
  email       text unique not null,
  name        text,
  created_at  timestamptz not null default now()
);

-- Seed your admin email(s) here (CHANGE THIS):
insert into public.admins (email, name) values
  ('admin@example.com', 'JUSTPS Admin')
on conflict (email) do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------- MEMBERS (applications + approved) ----------
do $$ begin
  create type member_status as enum ('pending','approved','rejected');
exception when duplicate_object then null; end $$;

create table if not exists public.members (
  id          uuid primary key default gen_random_uuid(),
  full_name   text not null,
  email       text not null,
  department  text,
  session     text,
  phone       text,
  interest    text,
  bio         text,
  photo_url   text,
  role        text default 'Member',
  status      member_status not null default 'pending',
  created_at  timestamptz not null default now(),
  approved_at timestamptz
);
create index if not exists members_status_idx on public.members(status);

-- ---------- COMMITTEE ----------
create table if not exists public.committee (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  role        text not null,
  photo_url   text,
  sort_order  int not null default 100,
  year        int not null default extract(year from now())::int,
  created_at  timestamptz not null default now()
);
create index if not exists committee_order_idx on public.committee(year, sort_order);

-- ---------- EVENTS + PHOTOS ----------
create table if not exists public.events (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  title        text not null,
  summary      text,
  cover_url    text,
  event_date   date,
  is_flagship  boolean not null default true,
  sort_order   int not null default 100,
  created_at   timestamptz not null default now()
);

create table if not exists public.event_photos (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events(id) on delete cascade,
  image_url   text not null,
  caption     text,
  sort_order  int not null default 100,
  created_at  timestamptz not null default now()
);
create index if not exists event_photos_event_idx on public.event_photos(event_id, sort_order);

-- ---------- GALLERY (spiral page) ----------
create table if not exists public.gallery (
  id          uuid primary key default gen_random_uuid(),
  image_url   text not null,
  title       text,
  author      text,
  featured    boolean not null default true,
  sort_order  int not null default 100,
  created_at  timestamptz not null default now()
);

-- ---------- ROW LEVEL SECURITY ----------
alter table public.members       enable row level security;
alter table public.committee     enable row level security;
alter table public.events        enable row level security;
alter table public.event_photos  enable row level security;
alter table public.gallery       enable row level security;
alter table public.admins        enable row level security;

create policy "read committee"    on public.committee    for select using (true);
create policy "write committee"   on public.committee    for all using (public.is_admin()) with check (public.is_admin());
create policy "read events"       on public.events       for select using (true);
create policy "write events"      on public.events       for all using (public.is_admin()) with check (public.is_admin());
create policy "read event_photos" on public.event_photos for select using (true);
create policy "write event_photos" on public.event_photos for all using (public.is_admin()) with check (public.is_admin());
create policy "read gallery"      on public.gallery      for select using (featured = true or public.is_admin());
create policy "write gallery"     on public.gallery      for all using (public.is_admin()) with check (public.is_admin());

create policy "anyone apply"      on public.members      for insert with check (status = 'pending');
create policy "admin read members"   on public.members   for select using (public.is_admin());
create policy "admin update members" on public.members   for update using (public.is_admin()) with check (public.is_admin());
create policy "admin delete members" on public.members   for delete using (public.is_admin());
create policy "admin read admins"    on public.admins    for select using (public.is_admin());

-- ---------- STORAGE ----------
insert into storage.buckets (id, name, public) values ('photos','photos', true)
on conflict (id) do nothing;

create policy "read photos"   on storage.objects for select using (bucket_id = 'photos');
create policy "upload photos" on storage.objects for insert with check (bucket_id = 'photos');
create policy "update photos" on storage.objects for update using (bucket_id = 'photos' and public.is_admin());
create policy "delete photos" on storage.objects for delete using (bucket_id = 'photos' and public.is_admin());

-- ---------- SEED flagship events ----------
insert into public.events (slug, title, summary, event_date, sort_order) values
  ('frames-of-just',   'Frames of JUST',                'Our varsity-day photography contest.',                  '2025-03-15', 10),
  ('arannyak-2',       'Arannyak 2.0',                  'A nature & wildlife expedition beyond the city.',       '2025-01-20', 20),
  ('orientation',      'Annual Orientation & Farewell', 'Welcoming the new batch and sending off the seniors.',  '2024-12-05', 30),
  ('photowalk',        'Photowalk for Enthusiasts',     'An open street photowalk through old Jashore.',         '2024-10-11', 40),
  ('talent-hunt',      'Talent Hunt',                   'Scouting the sharpest new eyes on campus.',             '2024-08-02', 50),
  ('chitro-bichitra',  'Chitro Bichitra',               'Our flagship exhibition of the year''s finest frames.', '2023-12-20', 60)
on conflict (slug) do nothing;

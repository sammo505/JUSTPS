-- ============================================================
--  JUSTPS — admin panel additions
--  Run this in the Supabase SQL editor AFTER schema.sql.
--  Safe to re-run (everything is IF NOT EXISTS / idempotent).
-- ============================================================

-- ---- advisors ------------------------------------------------
create table if not exists public.advisors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null default 'Advisor',
  dept text,
  photo_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.advisors enable row level security;

drop policy if exists "advisors read"  on public.advisors;
drop policy if exists "advisors write" on public.advisors;
create policy "advisors read"  on public.advisors for select using (true);
create policy "advisors write" on public.advisors for all
  using (public.is_admin()) with check (public.is_admin());

-- ---- site settings (single row: id = 1) ----------------------
create table if not exists public.site_settings (
  id int primary key default 1,
  hero_images text[] not null default '{}',
  about_text  text,
  theme       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  constraint site_settings_singleton check (id = 1)
);
alter table public.site_settings enable row level security;

drop policy if exists "settings read"  on public.site_settings;
drop policy if exists "settings write" on public.site_settings;
create policy "settings read"  on public.site_settings for select using (true);
create policy "settings write" on public.site_settings for all
  using (public.is_admin()) with check (public.is_admin());

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- ---- gallery: extra columns for filtering / manual ordering --
alter table public.gallery add column if not exists year       text;
alter table public.gallery add column if not exists event      text;
alter table public.gallery add column if not exists sort_order int  not null default 0;
alter table public.gallery add column if not exists visible    bool not null default true;
-- whether a gallery frame appears in the rotating 3D sphere (separate from the grid)
alter table public.gallery add column if not exists in_sphere  bool not null default true;

-- ---- event photos: whether each one also flows into the gallery grid --
alter table public.event_photos add column if not exists in_gallery bool not null default true;

-- make PostgREST pick up the new columns right away (avoids "column not found in schema cache")
notify pgrst, 'reload schema';

-- ---- gallery read policy: use `visible` instead of `featured` --
drop policy if exists "read gallery" on public.gallery;
create policy "read gallery" on public.gallery for select
  using (visible = true or public.is_admin());

-- ---- "Become a Member" inserts --------------------------------
-- The base schema's "anyone apply" policy (status = 'pending' only) covers the public form;
-- a check(true) policy here would let anyone insert already-approved members, so drop it.
drop policy if exists "public insert members" on public.members;

-- ---- seed a few advisors (skip if already present) -----------
insert into public.advisors (name, role, dept, sort_order)
select * from (values
  ('Dr. Kamrul Hasan',    'Chief Advisor', 'Dept. of Computer Science & Engineering', 1),
  ('Prof. Shirin Akter',  'Advisor',       'Dept. of Fine Arts & Media',              2),
  ('Dr. Mahfuzur Rahman', 'Advisor',       'Dept. of Physics',                        3),
  ('Rownak Jahan',        'Moderator',     'Office of Student Affairs',               4)
) as v(name, role, dept, sort_order)
where not exists (select 1 from public.advisors);

-- JUSTPS upgrade v3 — degree level on membership applications.
-- Run once in Supabase → SQL Editor. Safe to run again.

alter table public.members add column if not exists program text;

-- applications sent before this ran kept the level in "interest"; copy it over
update public.members
   set program = interest
 where program is null
   and interest in ('Honours', 'Masters', 'PhD');

-- refresh PostgREST so the new column is visible straight away
notify pgrst, 'reload schema';

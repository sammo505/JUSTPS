# JUSTPS — Photographic Society Website

Full-stack site for the **Jashore University of Science & Technology Photographic Society**.

**Stack:** Next.js 14 (App Router, TypeScript) · Tailwind CSS · Framer Motion · **Supabase** (Postgres + Auth + Storage) · deploy on **Vercel**.

---

## Why Supabase (the database)

It bundles the three things this project needs into one free service:

| Need | Supabase feature |
|------|------------------|
| Store members, events, event photos, committee, gallery | **Postgres** database |
| Admin logs in with **email** (magic link) | **Auth** |
| Upload member photos & event photowork | **Storage** buckets |
| "Only admins can approve / edit" | **Row Level Security** + `is_admin()` |

All defined in [`supabase/schema.sql`](supabase/schema.sql).

---

## Pages / routes

| Route | What it is |
|-------|-----------|
| `/` | Home — hero carousel, member/about + stats, **Our Flagship Events** accordion, committee (first 8) |
| `/join` | **Become a Member** — full application page (writes a `pending` member) |
| `/committee` | Full committee — **"See all"** target |
| `/events/[slug]` | **Photowork** page — 5–6 photos of one event ("View the photowork") |
| `/gallery` | **Featured gallery** — ReactBits-style **spiral** component |
| `/admin` | **Admin dashboard** (email-verified) — approve member images, assign roles, promote, change images, create events |

---

## Admin model

- Admin signs in at `/admin` with their **email** (Supabase magic link — no password).
- Access granted only if their email is in the `admins` table (seed it in `schema.sql`).
- RLS enforces it at the database level, so the dashboard *and* the data are protected.
- Admin can: **approve/reject** applications, **assign roles**, **promote** members to committee, **upload/replace** images, **create events** + add photowork.

---

## Local setup

```bash
npm install

# create a Supabase project at https://supabase.com (free),
# then in the SQL editor paste & run supabase/schema.sql
# (edit the admin email inside it first).

cp .env.example .env.local
#   NEXT_PUBLIC_SUPABASE_URL      -> Supabase > Settings > API > Project URL
#   NEXT_PUBLIC_SUPABASE_ANON_KEY -> Supabase > Settings > API > anon public key

npm run dev            # http://localhost:3000
```

---

## Deploy to Vercel

1. Push this folder to a **GitHub** repo.
2. On [vercel.com](https://vercel.com) → **New Project** → import the repo.
3. Add env vars `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. **Deploy** → `justps.vercel.app`.
5. In Supabase → **Authentication → URL Configuration**, add your Vercel URL to *Site URL* + *Redirect URLs* so admin magic-links work in production.

---

## Build status

- [x] Database schema + RLS + storage (`supabase/schema.sql`)
- [x] Project config (`package.json`, Tailwind, TS, Next)
- [x] Supabase clients (`lib/supabase`)
- [x] Home page
- [ ] `/join`, `/committee`, `/events/[slug]`, `/gallery` (spiral), `/admin` — building next

# Lancemart Reality — Realty CRM

AI-assisted, multi-tenant real-estate CRM for Indian developers. Capture leads
from every source, score them, route them to the right agent, and work the
pipeline — with compliance and consent built in.

**Phase 1 (this repo):** foundation + CRM core — auth, multi-tenant isolation,
dashboard KPIs, leads table + detail drawer, agents, projects/settings, and the
lead ingestion/scoring/assignment edge functions.

## Stack

- **Next.js 16** (App Router, RSC) + **React 19** + **TypeScript**
- **Tailwind CSS v4** + **shadcn/ui** (Radix) — warm-neutral + gold design system, full dark mode
- **Supabase** — Postgres, Auth, Realtime, Edge Functions, Row-Level Security
- **TanStack Query** + **Zustand** state, **Recharts**, **Framer Motion**, **date-fns**, **Lucide**

## Getting started

```bash
pnpm install
cp .env.example .env.local   # fill in your Supabase keys
pnpm dev
```

Open http://localhost:3000.

### Environment

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (public) key |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (server only) |

## Database

Migrations live in `supabase/migrations`. Apply them with the Supabase CLI or
the dashboard SQL editor:

- `0001_init.sql` — tables, indexes, RLS, tenant bootstrap RPC
- `0002_dashboard.sql` — `dashboard_metrics()` KPI RPC

Seed demo data (1 tenant, 3 agents, 2 projects, 50 leads) with `supabase/seed.sql`.

## Edge functions

`supabase/functions/` — deploy with `supabase functions deploy <name>`:

- **normalize-lead** — ingest a raw lead from any source → map, dedupe, score, assign
- **score-lead** — recompute a lead's 0–100 AI score
- **assign-lead** — language + specialization + load-balanced routing

## Project layout

```
src/
  app/
    (auth)/            login, signup, forgot-password
    (dashboard)/       dashboard, leads, agents, settings, settings/projects
    auth/callback/     OAuth + email-confirm handler
  components/          ui (shadcn), dashboard, leads, agents, settings
  lib/                 supabase clients, auth, types, formatting, constants
supabase/
  migrations/  functions/  seed.sql
```

---

🤖 Built with [Claude Code](https://claude.com/claude-code)

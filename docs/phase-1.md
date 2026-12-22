# Phase 1: Foundation and CRM Core

## What this phase delivers

When Phase 1 is done, a developer can:
- Sign up and log in to their own tenant
- See a dashboard with live KPI cards
- View, filter, search, and sort their leads
- Open any lead and see the full detail drawer (timeline, source, score, assigned agent)
- Add and manage their sales team (agents with languages and specializations)
- Configure their tenant settings (branding, timezone, project details)

This phase is the skeleton. No leads flow in automatically yet (that is Phase 2). No AI replies (Phase 3). But the database, auth, multi-tenant isolation, and the entire frontend shell are production-ready.

---

## Prerequisites from your side

| What | Why | When needed |
|------|-----|-------------|
| Supabase account (free tier is fine to start) | Database, auth, realtime, storage | Before we start |
| Vercel account | Frontend deployment | Before we start |
| GitHub repo (I will set up the monorepo) | Version control | Before we start |
| Domain name (optional for Phase 1) | Custom URL | Can wait until Phase 6 |
| Logo (PNG or SVG) and brand colors (hex codes) | Branding the dashboard | Before UI work |
| List of 2 to 3 real projects with: name, location, price range, unit types, RERA number, possession date | Seed data for testing | Before testing |

---

## Database schema (Supabase PostgreSQL)

### Table: tenants
The root of multi-tenancy. Every other table has a tenant_id foreign key with RLS.

```sql
create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  logo_url text,
  primary_color text default '#D4A843',
  timezone text default 'Asia/Kolkata',
  owner_id uuid references auth.users(id),
  plan text default 'trial',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### Table: projects
Each developer has multiple projects (buildings/towers).

```sql
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) not null,
  name text not null,
  location text,
  city text,
  state text,
  rera_number text,
  possession_date date,
  total_units integer,
  sold_units integer default 0,
  price_min bigint,
  price_max bigint,
  unit_types text[],
  brochure_url text,
  walkthrough_url text,
  status text default 'active',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### Table: leads
The central lead store. Every lead from every source normalizes into this.

```sql
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) not null,
  project_id uuid references public.projects(id),
  
  -- identity
  first_name text,
  last_name text,
  phone text,
  email text,
  city text,
  state text,
  language text default 'en',
  
  -- source
  source text not null, -- '99acres', 'magicbricks', 'housing', 'meta', 'google', 'website', 'walkin', 'referral', 'csv'
  source_id text, -- external ID from the source
  source_url text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  
  -- qualification
  score integer default 0, -- 0 to 100
  stage text default 'new', -- new, contacted, qualified, viewing_booked, viewing_done, booking, closed_won, closed_lost
  budget_min bigint,
  budget_max bigint,
  timeline text, -- 'immediate', '3_months', '6_months', '1_year', 'investment'
  unit_preference text,
  purpose text, -- 'end_use', 'investment'
  
  -- assignment
  assigned_agent_id uuid references public.agents(id),
  assigned_at timestamptz,
  
  -- engagement
  walkthrough_opened boolean default false,
  walkthrough_time_seconds integer default 0,
  walkthrough_rooms_viewed jsonb default '[]',
  brochure_opened boolean default false,
  
  -- consent
  consent_sms boolean default false,
  consent_whatsapp boolean default false,
  consent_email boolean default false,
  consent_call boolean default false,
  consent_captured_at timestamptz,
  consent_source text,
  
  -- meta
  tags text[] default '{}',
  notes text,
  next_action text,
  next_action_at timestamptz,
  is_duplicate boolean default false,
  merged_into uuid references public.leads(id),
  
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Indexes for fast queries
create index idx_leads_tenant on public.leads(tenant_id);
create index idx_leads_stage on public.leads(tenant_id, stage);
create index idx_leads_phone on public.leads(tenant_id, phone);
create index idx_leads_score on public.leads(tenant_id, score desc);
create index idx_leads_created on public.leads(tenant_id, created_at desc);
```

### Table: agents
Sales team members.

```sql
create table public.agents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) not null,
  user_id uuid references auth.users(id),
  name text not null,
  email text,
  phone text,
  avatar_url text,
  role text default 'agent', -- 'agent', 'team_lead', 'admin'
  languages text[] default '{en}',
  specializations text[] default '{}', -- project IDs or area names
  max_leads_per_day integer default 20,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### Table: conversations
Every message (WhatsApp, SMS, email, voice, internal note).

```sql
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) not null,
  lead_id uuid references public.leads(id) not null,
  agent_id uuid references public.agents(id),
  
  channel text not null, -- 'whatsapp', 'sms', 'email', 'voice', 'note'
  direction text not null, -- 'inbound', 'outbound', 'system'
  
  content text,
  content_type text default 'text', -- 'text', 'image', 'pdf', 'audio', 'video', 'link'
  media_url text,
  
  -- AI metadata
  ai_generated boolean default false,
  ai_model text,
  sentiment text, -- 'interested', 'neutral', 'not_interested', 'angry', 'urgent'
  
  -- compliance
  rera_number text,
  consent_verified boolean default false,
  quiet_hours_checked boolean default false,
  
  created_at timestamptz default now()
);

create index idx_conv_lead on public.conversations(lead_id, created_at desc);
```

### Table: events
Unified event store for all system activity (audit trail).

```sql
create table public.events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) not null,
  lead_id uuid references public.leads(id),
  agent_id uuid references public.agents(id),
  
  event_type text not null, -- 'lead_created', 'lead_scored', 'lead_assigned', 'message_sent', 'call_made', 'viewing_booked', 'booking_confirmed', 'stage_changed', 'consent_captured', 'walkthrough_opened'
  event_data jsonb default '{}',
  
  created_at timestamptz default now()
);

create index idx_events_tenant on public.events(tenant_id, created_at desc);
create index idx_events_lead on public.events(lead_id, created_at desc);
```

### Table: consent_log
Immutable compliance audit trail.

```sql
create table public.consent_log (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) not null,
  lead_id uuid references public.leads(id) not null,
  
  channel text not null, -- 'whatsapp', 'sms', 'email', 'call'
  action text not null, -- 'opted_in', 'opted_out', 'consent_refreshed'
  source text, -- 'website_form', 'whatsapp_reply', 'manual'
  source_url text,
  ip_address text,
  
  captured_at timestamptz default now()
);

-- This table is append-only. No updates, no deletes.
```

### Row Level Security (applied to every table)

```sql
-- Example for leads table (same pattern for all tables)
alter table public.leads enable row level security;

create policy "Users can view leads in their tenant"
  on public.leads for select
  using (tenant_id = (select tenant_id from public.agents where user_id = auth.uid() limit 1));

create policy "Users can insert leads in their tenant"
  on public.leads for insert
  with check (tenant_id = (select tenant_id from public.agents where user_id = auth.uid() limit 1));

create policy "Users can update leads in their tenant"
  on public.leads for update
  using (tenant_id = (select tenant_id from public.agents where user_id = auth.uid() limit 1));
```

---

## Frontend pages (Next.js 15)

### Layout structure

```
app/
  layout.tsx                    root layout (fonts, theme provider)
  (auth)/
    login/page.tsx              email/password + Google OAuth
    signup/page.tsx             create tenant + first admin user
    forgot-password/page.tsx
  (dashboard)/
    layout.tsx                  sidebar + topbar + mobile nav
    page.tsx                    KPI dashboard
    leads/
      page.tsx                  leads table (server component with client filters)
      [id]/page.tsx             lead detail page (alternative to drawer)
    agents/
      page.tsx                  agent list + add/edit modal
    settings/
      page.tsx                  tenant settings (profile, branding, timezone)
      projects/page.tsx         manage projects (add/edit/archive)
```

### Dashboard KPI cards (6 cards, same as prototype)

| Card | Data source | Update |
|------|------------|--------|
| New leads (24h) | `leads` where created_at > now() - 24h | Realtime |
| Speed to lead (avg) | `events` where event_type = 'message_sent', diff from lead created_at | Hourly |
| Viewings booked (this week) | `leads` where stage = 'viewing_booked' this week | Realtime |
| Active deals | `leads` where stage in ('viewing_done', 'booking') | Realtime |
| Revenue MTD | `leads` where stage = 'closed_won' this month, sum of budget_max | Daily |
| Overdue follow-ups | `leads` where next_action_at < now() | Realtime |

### Leads table features

- Server-side pagination (50 per page)
- Column sorting: name, score, stage, source, created_at, assigned_agent
- Filters: stage, source, score range, assigned agent, date range, language
- Search: name, phone, email (full text)
- Bulk actions: assign, change stage, add tag, export CSV
- Lead detail drawer (slides in from right):
  - Contact info, score badge, stage badge
  - Full conversation timeline (all messages, calls, notes)
  - Walkthrough engagement (rooms viewed, time spent)
  - Activity log (events)
  - Quick actions: change stage, reassign, add note, schedule follow-up

### UI/UX approach

The frontend will NOT look like AI-generated code. Here is the design system:

- **Font:** Inter (clean, professional, used by Linear, Vercel, Stripe)
- **Color palette:** Warm neutrals (not cold grays), gold accent for CTAs, red for alerts, green for success
- **Spacing:** Generous whitespace, 8px grid system
- **Cards:** Subtle borders (1px), slight background tint, 16px border-radius
- **Tables:** Hover highlights, sticky header, comfortable row height (52px)
- **Sidebar:** Collapsible, icons + labels, active state with left border accent
- **Animations:** Framer Motion for drawer slide, card mount, toast notifications
- **Dark mode:** Full dark mode support from day 1 (the owner dashboard will look premium)
- **Mobile:** Fully responsive, bottom nav on mobile, swipeable drawer

Libraries:
- shadcn/ui for base components (Button, Input, Select, Dialog, Sheet, Table, Badge, Avatar, Tooltip)
- Recharts for dashboard charts (line, bar, funnel)
- TanStack Table for the leads table (sorting, filtering, pagination)
- TanStack Query for server state management
- Zustand for client state (sidebar open/closed, active filters)
- date-fns for date formatting (not moment)
- Framer Motion for animations
- Lucide React for icons

---

## Edge Functions (Supabase)

### normalize-lead
Called by every lead ingestion webhook. Takes raw lead data from any source, maps it to the Lead Object schema, checks for duplicates, runs initial scoring, and inserts.

```typescript
// supabase/functions/normalize-lead/index.ts
// Input: { source, raw_data, tenant_id }
// Steps:
// 1. Map source-specific fields to Lead Object
// 2. Phone number normalization (E.164)
// 3. Duplicate check (phone + tenant_id)
// 4. If duplicate: merge, update score, log event
// 5. If new: insert lead, log event, trigger assignment
// 6. Return { lead_id, is_duplicate, score }
```

### score-lead
Runs the AI scoring model. Called on lead creation and on every significant engagement event.

```typescript
// supabase/functions/score-lead/index.ts
// Input: { lead_id }
// Scoring factors (weighted):
// - Source quality: website/Google brand (high) vs Meta broad (medium) vs portal (medium)
// - Budget match: within project range (high) vs close (medium) vs far (low)
// - Timeline: immediate (high) vs 3 months (medium) vs 1 year (low)
// - Engagement: walkthrough opened +15, brochure opened +10, replied to WhatsApp +20
// - Recency: decays over time
// Output: score 0-100, updates lead record
```

### assign-lead
Smart assignment based on language, specialization, and load balancing.

```typescript
// supabase/functions/assign-lead/index.ts
// Input: { lead_id, tenant_id }
// Logic:
// 1. Get lead's language and project
// 2. Find agents who speak that language
// 3. Among those, find agents who specialize in that project/area
// 4. Among those, pick the one with the lowest current load (leads assigned today)
// 5. If no language match, assign to team lead
// 6. Update lead.assigned_agent_id, log event
```

---

## Completion checklist for Phase 1

- [ ] Supabase project created with all 7 tables
- [ ] RLS policies on every table
- [ ] Auth configured (email + Google OAuth)
- [ ] Next.js 15 project initialized with the monorepo structure
- [ ] Tailwind + shadcn/ui configured
- [ ] Auth pages (login, signup, forgot password) working
- [ ] Dashboard layout (sidebar, topbar, mobile nav) working
- [ ] KPI cards rendering with Supabase Realtime subscription
- [ ] Leads page with server-side table, filters, search, sort
- [ ] Lead detail drawer with conversation timeline
- [ ] Agents page with add/edit
- [ ] Settings page with tenant profile and project management
- [ ] Seed data script (sample tenant, 50 leads, 3 agents, 2 projects)
- [ ] Deployed to Vercel (preview URL working)
- [ ] Mobile responsive on all pages
- [ ] Dark mode toggle working

---

## Estimated time for Phase 1

| Task | Effort |
|------|--------|
| Supabase setup + schema + RLS | 3 to 4 hours |
| Auth flow (login, signup, forgot) | 2 to 3 hours |
| Dashboard layout + sidebar + topbar | 3 to 4 hours |
| KPI cards with Realtime | 2 to 3 hours |
| Leads table + filters + search | 4 to 5 hours |
| Lead detail drawer | 3 to 4 hours |
| Agents page | 2 to 3 hours |
| Settings + projects | 2 to 3 hours |
| Edge Functions (normalize, score, assign) | 3 to 4 hours |
| Seed data + testing | 1 to 2 hours |
| Deploy + mobile responsive polish | 2 to 3 hours |
| **Total** | **27 to 38 hours** |

With Claude Code working in parallel sessions, this is 2 to 3 focused days.

---

## What comes next (Phase 2 preview)

Phase 2 connects the lead sources. n8n webhooks for 99acres, MagicBricks, Housing.com (email parsing), Meta Lead Ads (direct API), Google Ads lead forms, and website forms. When Phase 2 is done, leads arrive automatically, get scored, get assigned, and appear on the dashboard in real time. The developer never manually adds a lead again.

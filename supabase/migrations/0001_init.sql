-- ============================================================================
-- Lancemart Reality — Phase 1 schema
-- Multi-tenant CRM core: tenants, projects, agents, leads, conversations,
-- events, consent_log. RLS on every table, isolated by tenant.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- tenants
-- ---------------------------------------------------------------------------
create table if not exists public.tenants (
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

-- ---------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade not null,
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

-- ---------------------------------------------------------------------------
-- agents  (sales team members, maps auth.users -> tenant)
-- ---------------------------------------------------------------------------
create table if not exists public.agents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade not null,
  user_id uuid references auth.users(id),
  name text not null,
  email text,
  phone text,
  avatar_url text,
  role text default 'agent',               -- 'agent', 'team_lead', 'admin'
  languages text[] default '{en}',
  specializations text[] default '{}',
  max_leads_per_day integer default 20,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists idx_agents_tenant on public.agents(tenant_id);
create index if not exists idx_agents_user on public.agents(user_id);

-- ---------------------------------------------------------------------------
-- leads
-- ---------------------------------------------------------------------------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade not null,
  project_id uuid references public.projects(id) on delete set null,

  -- identity
  first_name text,
  last_name text,
  phone text,
  email text,
  city text,
  state text,
  language text default 'en',

  -- source
  source text not null,
  source_id text,
  source_url text,
  utm_source text,
  utm_medium text,
  utm_campaign text,

  -- qualification
  score integer default 0,
  stage text default 'new',
  budget_min bigint,
  budget_max bigint,
  timeline text,
  unit_preference text,
  purpose text,

  -- assignment
  assigned_agent_id uuid references public.agents(id) on delete set null,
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
  merged_into uuid references public.leads(id) on delete set null,

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists idx_leads_tenant on public.leads(tenant_id);
create index if not exists idx_leads_stage on public.leads(tenant_id, stage);
create index if not exists idx_leads_phone on public.leads(tenant_id, phone);
create index if not exists idx_leads_score on public.leads(tenant_id, score desc);
create index if not exists idx_leads_created on public.leads(tenant_id, created_at desc);
create index if not exists idx_leads_agent on public.leads(assigned_agent_id);

-- ---------------------------------------------------------------------------
-- conversations
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade not null,
  lead_id uuid references public.leads(id) on delete cascade not null,
  agent_id uuid references public.agents(id) on delete set null,

  channel text not null,
  direction text not null,

  content text,
  content_type text default 'text',
  media_url text,

  ai_generated boolean default false,
  ai_model text,
  sentiment text,

  rera_number text,
  consent_verified boolean default false,
  quiet_hours_checked boolean default false,

  created_at timestamptz default now()
);
create index if not exists idx_conv_lead on public.conversations(lead_id, created_at desc);
create index if not exists idx_conv_tenant on public.conversations(tenant_id);

-- ---------------------------------------------------------------------------
-- events  (audit trail)
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade not null,
  lead_id uuid references public.leads(id) on delete cascade,
  agent_id uuid references public.agents(id) on delete set null,

  event_type text not null,
  event_data jsonb default '{}',

  created_at timestamptz default now()
);
create index if not exists idx_events_tenant on public.events(tenant_id, created_at desc);
create index if not exists idx_events_lead on public.events(lead_id, created_at desc);

-- ---------------------------------------------------------------------------
-- consent_log  (append-only compliance trail)
-- ---------------------------------------------------------------------------
create table if not exists public.consent_log (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade not null,
  lead_id uuid references public.leads(id) on delete cascade not null,

  channel text not null,
  action text not null,
  source text,
  source_url text,
  ip_address text,

  captured_at timestamptz default now()
);
create index if not exists idx_consent_lead on public.consent_log(lead_id, captured_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
drop trigger if exists trg_tenants_updated on public.tenants;
create trigger trg_tenants_updated before update on public.tenants
  for each row execute function public.set_updated_at();
drop trigger if exists trg_projects_updated on public.projects;
create trigger trg_projects_updated before update on public.projects
  for each row execute function public.set_updated_at();
drop trigger if exists trg_agents_updated on public.agents;
create trigger trg_agents_updated before update on public.agents
  for each row execute function public.set_updated_at();
drop trigger if exists trg_leads_updated on public.leads;
create trigger trg_leads_updated before update on public.leads
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- tenant helper (SECURITY DEFINER avoids RLS recursion on agents)
-- ---------------------------------------------------------------------------
create or replace function public.current_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select tenant_id from public.agents where user_id = auth.uid() limit 1;
$$;

-- ---------------------------------------------------------------------------
-- signup bootstrap: create a tenant + admin agent for the current user
-- ---------------------------------------------------------------------------
create or replace function public.create_tenant_for_user(
  p_name text,
  p_slug text,
  p_full_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_tenant_id uuid;
  v_email text;
  v_slug text;
  v_suffix int := 0;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  -- a user may own exactly one tenant in Phase 1
  if exists (select 1 from public.agents where user_id = v_uid) then
    return (select tenant_id from public.agents where user_id = v_uid limit 1);
  end if;

  select email into v_email from auth.users where id = v_uid;

  -- ensure slug uniqueness
  v_slug := regexp_replace(lower(coalesce(nullif(p_slug,''), p_name)), '[^a-z0-9]+', '-', 'g');
  v_slug := trim(both '-' from v_slug);
  if v_slug = '' then v_slug := 'tenant'; end if;
  while exists (select 1 from public.tenants where slug = v_slug) loop
    v_suffix := v_suffix + 1;
    v_slug := regexp_replace(lower(coalesce(nullif(p_slug,''), p_name)), '[^a-z0-9]+', '-', 'g') || '-' || v_suffix;
  end loop;

  insert into public.tenants (name, slug, owner_id)
  values (p_name, v_slug, v_uid)
  returning id into v_tenant_id;

  insert into public.agents (tenant_id, user_id, name, email, role)
  values (v_tenant_id, v_uid, coalesce(p_full_name, split_part(v_email,'@',1)), v_email, 'admin');

  return v_tenant_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.tenants       enable row level security;
alter table public.projects      enable row level security;
alter table public.agents        enable row level security;
alter table public.leads         enable row level security;
alter table public.conversations enable row level security;
alter table public.events        enable row level security;
alter table public.consent_log   enable row level security;

-- tenants: a user sees/updates only their own tenant
drop policy if exists tenants_select on public.tenants;
create policy tenants_select on public.tenants for select
  using (id = public.current_tenant_id());
drop policy if exists tenants_update on public.tenants;
create policy tenants_update on public.tenants for update
  using (id = public.current_tenant_id());

-- generic tenant-scoped policies for the rest
do $$
declare t text;
begin
  foreach t in array array['projects','agents','leads','conversations','events'] loop
    execute format('drop policy if exists %1$s_select on public.%1$s;', t);
    execute format('create policy %1$s_select on public.%1$s for select using (tenant_id = public.current_tenant_id());', t);
    execute format('drop policy if exists %1$s_insert on public.%1$s;', t);
    execute format('create policy %1$s_insert on public.%1$s for insert with check (tenant_id = public.current_tenant_id());', t);
    execute format('drop policy if exists %1$s_update on public.%1$s;', t);
    execute format('create policy %1$s_update on public.%1$s for update using (tenant_id = public.current_tenant_id()) with check (tenant_id = public.current_tenant_id());', t);
    execute format('drop policy if exists %1$s_delete on public.%1$s;', t);
    execute format('create policy %1$s_delete on public.%1$s for delete using (tenant_id = public.current_tenant_id());', t);
  end loop;
end $$;

-- consent_log: append-only (select + insert only, no update/delete)
drop policy if exists consent_log_select on public.consent_log;
create policy consent_log_select on public.consent_log for select
  using (tenant_id = public.current_tenant_id());
drop policy if exists consent_log_insert on public.consent_log;
create policy consent_log_insert on public.consent_log for insert
  with check (tenant_id = public.current_tenant_id());

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------
do $$
begin
  begin execute 'alter publication supabase_realtime add table public.leads'; exception when duplicate_object then null; end;
  begin execute 'alter publication supabase_realtime add table public.events'; exception when duplicate_object then null; end;
  begin execute 'alter publication supabase_realtime add table public.conversations'; exception when duplicate_object then null; end;
end $$;

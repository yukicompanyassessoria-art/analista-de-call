-- Schema inicial: leads, calls, analyses

create extension if not exists "pgcrypto";

-- LEADS
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text,
  company text,
  email text,
  phone text,
  segment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists leads_owner_idx on public.leads(owner_id, created_at desc);

-- CALLS
create table if not exists public.calls (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  title text,
  source text not null default 'manual', -- manual | tldv_webhook | tldv_api
  external_id text,                       -- id no tl;dv quando aplicavel
  meeting_url text,
  scheduled_at timestamptz,
  duration_seconds integer,
  transcript text not null,
  participants jsonb,
  status text not null default 'pending', -- pending | analyzing | done | failed
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists calls_owner_idx on public.calls(owner_id, created_at desc);
create index if not exists calls_lead_idx on public.calls(lead_id);
create unique index if not exists calls_external_uniq on public.calls(owner_id, external_id) where external_id is not null;

-- ANALYSES
create table if not exists public.analyses (
  id uuid primary key default gen_random_uuid(),
  call_id uuid not null references public.calls(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  model text not null,
  fit_score integer,                    -- 0..100
  payload jsonb not null,               -- estrutura completa (ver schema.ts)
  input_tokens integer,
  output_tokens integer,
  cache_read_tokens integer,
  cache_creation_tokens integer,
  created_at timestamptz not null default now()
);

create index if not exists analyses_call_idx on public.analyses(call_id, created_at desc);
create index if not exists analyses_owner_idx on public.analyses(owner_id, created_at desc);

-- RLS
alter table public.leads enable row level security;
alter table public.calls enable row level security;
alter table public.analyses enable row level security;

create policy "leads_owner_all" on public.leads
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "calls_owner_all" on public.calls
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "analyses_owner_all" on public.analyses
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- trigger updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists leads_updated_at on public.leads;
create trigger leads_updated_at before update on public.leads
  for each row execute function public.set_updated_at();

drop trigger if exists calls_updated_at on public.calls;
create trigger calls_updated_at before update on public.calls
  for each row execute function public.set_updated_at();

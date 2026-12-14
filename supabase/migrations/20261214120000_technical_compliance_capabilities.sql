-- Technical & Compliance capability foundations.
-- Secrets are references only: the actual OAuth secret must be held in a
-- server-side vault/KMS and never in frontend or database configuration.

create table public.nrs_code_mappings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  source_type text not null check (source_type in ('tax','product','service','invoice_field','unit','currency')),
  source_code text not null,
  nrs_code text not null,
  nrs_description text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id,source_type,source_code)
);

create table public.nrs_integration_connections (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  system_type text not null check (system_type in ('erp','accounting','pos','custom_api')),
  base_url text,
  auth_scheme text not null default 'oauth2' check (auth_scheme in ('oauth2','api_key','none')),
  oauth_client_id text,
  oauth_secret_ref text,
  tls_required boolean not null default true,
  ndpr_enabled boolean not null default true,
  status text not null default 'draft' check (status in ('draft','configured','verified','disabled')),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint nrs_no_oauth_secret_value check (oauth_secret_ref is null or oauth_secret_ref not like 'Bearer %')
);

create table public.nrs_compliance_checks (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  submission_id uuid references public.nrs_submissions(id) on delete set null,
  invoice_id uuid references public.invoices(id) on delete set null,
  check_type text not null check (check_type in ('schema','ubl','irn','signing','security','total','customer','tax','data_protection')),
  status text not null default 'pending' check (status in ('pending','passed','warning','failed')),
  findings jsonb not null default '[]'::jsonb,
  environment text not null default 'simulation' check (environment in ('development','simulation','official_nrs')),
  is_simulated boolean not null default true,
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint nrs_compliance_simulated_only check (environment <> 'official_nrs' and is_simulated=true)
);

create index nrs_code_mappings_business_idx on public.nrs_code_mappings(business_id);
create index nrs_connections_business_idx on public.nrs_integration_connections(business_id);
create index nrs_compliance_business_idx on public.nrs_compliance_checks(business_id);
create index nrs_compliance_submission_idx on public.nrs_compliance_checks(submission_id);

create trigger nrs_code_mappings_set_updated_at before update on public.nrs_code_mappings for each row execute function public.set_updated_at();
create trigger nrs_connections_set_updated_at before update on public.nrs_integration_connections for each row execute function public.set_updated_at();

alter table public.nrs_code_mappings enable row level security;
alter table public.nrs_integration_connections enable row level security;
alter table public.nrs_compliance_checks enable row level security;

create policy nrs_code_mapping_select on public.nrs_code_mappings for select to authenticated using (public.can_access_business(business_id));
create policy nrs_code_mapping_manage on public.nrs_code_mappings for all to authenticated using (public.can_manage_business(business_id)) with check (public.can_manage_business(business_id));
create policy nrs_connection_select on public.nrs_integration_connections for select to authenticated using (public.can_access_business(business_id));
create policy nrs_connection_manage on public.nrs_integration_connections for all to authenticated using (public.can_manage_business(business_id)) with check (public.can_manage_business(business_id));
create policy nrs_compliance_select on public.nrs_compliance_checks for select to authenticated using (public.can_access_business(business_id));
create policy nrs_compliance_manage on public.nrs_compliance_checks for all to authenticated using (public.can_manage_business(business_id)) with check (public.can_manage_business(business_id));

-- NRS System Integrator simulation environment. Engineering simulation only.

create table public.nrs_integration_settings (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  environment text not null default 'simulation' check (environment in ('development','simulation','official_nrs')),
  provider_type text not null default 'mock' check (provider_type in ('mock','real')),
  is_official_authorized boolean not null default false,
  official_config_verified_at timestamptz,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint nrs_official_settings_safe check (
    (environment='official_nrs' and provider_type='real' and is_official_authorized=true)
    or environment <> 'official_nrs'
  ),
  constraint nrs_mock_only_outside_official check (environment='official_nrs' or provider_type='mock')
);

create table public.nrs_test_taxpayers (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null, tin text not null, rc_number text, address text,
  registration_status text not null default 'pending' check (registration_status in ('pending','registered','rejected','SIMULATED')),
  environment text not null default 'simulation' check (environment in ('development','simulation','official_nrs')),
  is_simulated boolean not null default true, simulated_response jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (business_id,tin,environment),
  constraint nrs_taxpayer_simulation_label check (environment <> 'official_nrs' and is_simulated=true)
);

create table public.nrs_test_service_ids (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
  taxpayer_id uuid not null references public.nrs_test_taxpayers(id) on delete cascade,
  service_id text not null, environment text not null default 'simulation' check (environment in ('development','simulation','official_nrs')),
  is_simulated boolean not null default true, active boolean not null default true, created_at timestamptz not null default now(),
  constraint nrs_service_id_simulation_label check (environment <> 'official_nrs' and is_simulated=true),
  unique (business_id,environment,service_id)
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete restrict,
  invoice_number text not null, issue_date date not null default current_date, due_date date,
  currency text not null default 'NGN',
  status text not null default 'draft' check (status in ('draft','validated','signed','submitted','accepted','rejected','failed')),
  subtotal numeric(14,2) not null default 0 check (subtotal>=0), tax_total numeric(14,2) not null default 0 check (tax_total>=0),
  discount_total numeric(14,2) not null default 0 check (discount_total>=0), grand_total numeric(14,2) not null default 0 check (grand_total>=0),
  notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (business_id,invoice_number)
);

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(), invoice_id uuid not null references public.invoices(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  catalogue_item_id uuid references public.catalogue_items(id) on delete set null,
  description text not null, quantity numeric(14,4) not null check (quantity>0), unit_price numeric(14,2) not null check (unit_price>=0),
  tax_code text, tax_rate numeric(7,4) not null default 0, line_subtotal numeric(14,2) not null default 0,
  tax_amount numeric(14,2) not null default 0, line_total numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

create table public.nrs_test_signing_certificates (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
  environment text not null default 'simulation' check (environment in ('development','simulation')),
  status text not null default 'valid' check (status in ('valid','expired','revoked','SIMULATED')),
  certificate_fingerprint text not null, valid_from timestamptz not null, valid_until timestamptz not null,
  is_simulated boolean not null default true, provider_boundary text not null default 'mock_signing' check (provider_boundary in ('mock_signing','cloud_kms')),
  created_at timestamptz not null default now(), constraint nrs_certificate_must_be_simulated check (is_simulated=true)
);

create table public.nrs_submissions (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null, taxpayer_id uuid references public.nrs_test_taxpayers(id) on delete set null,
  environment text not null default 'simulation' check (environment in ('development','simulation','official_nrs')),
  provider_type text not null default 'mock' check (provider_type in ('mock','real')),
  scenario text not null,
  status text not null default 'queued' check (status in ('queued','normalized','validated','signed','submitted','accepted','rejected','timeout','failed','retrying')),
  is_simulated boolean not null default true, irn text, service_id text,
  canonical_payload jsonb not null default '{}'::jsonb, ubl_payload jsonb not null default '{}'::jsonb,
  validation_errors jsonb not null default '[]'::jsonb, signed_payload jsonb,
  simulated_response jsonb not null default '{}'::jsonb, test_qr text, attempt_count integer not null default 0,
  submitted_at timestamptz, accepted_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint nrs_submission_environment_provider check (
    (environment='official_nrs' and provider_type='real' and is_simulated=false)
    or (environment <> 'official_nrs' and provider_type='mock' and is_simulated=true)
  ),
  constraint nrs_submission_simulated_status_label check (is_simulated=false or simulated_response->>'label'='SIMULATED')
);

create table public.nrs_submission_attempts (
  id uuid primary key default gen_random_uuid(), submission_id uuid not null references public.nrs_submissions(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  attempt_number integer not null check (attempt_number>=1), phase text not null, status text not null, is_simulated boolean not null default true,
  request_payload jsonb not null default '{}'::jsonb, response_payload jsonb not null default '{}'::jsonb,
  validation_errors jsonb not null default '[]'::jsonb, started_at timestamptz not null default now(), completed_at timestamptz,
  unique (submission_id,attempt_number,phase)
);

create table public.nrs_audit_events (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
  submission_id uuid references public.nrs_submissions(id) on delete cascade,
  environment text not null check (environment in ('development','simulation','official_nrs')),
  provider_type text not null check (provider_type in ('mock','real')),
  event_type text not null, is_simulated boolean not null default true,
  actor_user_id uuid references auth.users(id) on delete set null, details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint nrs_audit_environment_separation check (
    (environment='official_nrs' and provider_type='real' and is_simulated=false)
    or (environment <> 'official_nrs' and provider_type='mock' and is_simulated=true)
  )
);

create index nrs_taxpayer_business_idx on public.nrs_test_taxpayers(business_id);
create index nrs_service_business_idx on public.nrs_test_service_ids(business_id);
create index nrs_submissions_business_idx on public.nrs_submissions(business_id);
create index nrs_attempts_business_idx on public.nrs_submission_attempts(business_id);
create index nrs_audit_business_idx on public.nrs_audit_events(business_id);
create index invoices_business_idx on public.invoices(business_id);
create index invoice_items_business_idx on public.invoice_items(business_id);

create trigger nrs_integration_settings_set_updated_at before update on public.nrs_integration_settings for each row execute function public.set_updated_at();
create trigger nrs_test_taxpayers_set_updated_at before update on public.nrs_test_taxpayers for each row execute function public.set_updated_at();
create trigger nrs_submissions_set_updated_at before update on public.nrs_submissions for each row execute function public.set_updated_at();
create trigger invoices_set_updated_at before update on public.invoices for each row execute function public.set_updated_at();

alter table public.nrs_integration_settings enable row level security;
alter table public.nrs_test_taxpayers enable row level security;
alter table public.nrs_test_service_ids enable row level security;
alter table public.nrs_test_signing_certificates enable row level security;
alter table public.nrs_submissions enable row level security;
alter table public.nrs_submission_attempts enable row level security;
alter table public.nrs_audit_events enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;

create policy nrs_settings_select on public.nrs_integration_settings for select to authenticated using (public.can_access_business(business_id));
create policy nrs_settings_manage on public.nrs_integration_settings for all to authenticated using (public.can_manage_business(business_id)) with check (public.can_manage_business(business_id));
create policy nrs_taxpayer_select on public.nrs_test_taxpayers for select to authenticated using (public.can_access_business(business_id));
create policy nrs_taxpayer_manage on public.nrs_test_taxpayers for all to authenticated using (public.can_manage_business(business_id)) with check (public.can_manage_business(business_id) and environment <> 'official_nrs' and is_simulated=true);
create policy nrs_service_select on public.nrs_test_service_ids for select to authenticated using (public.can_access_business(business_id));
create policy nrs_service_manage on public.nrs_test_service_ids for all to authenticated using (public.can_manage_business(business_id)) with check (public.can_manage_business(business_id) and environment <> 'official_nrs' and is_simulated=true);
create policy nrs_cert_select on public.nrs_test_signing_certificates for select to authenticated using (public.can_access_business(business_id));
create policy nrs_cert_manage on public.nrs_test_signing_certificates for all to authenticated using (public.can_manage_business(business_id)) with check (is_simulated=true);
create policy nrs_submission_select on public.nrs_submissions for select to authenticated using (public.can_access_business(business_id));
create policy nrs_submission_manage on public.nrs_submissions for all to authenticated using (public.can_manage_business(business_id)) with check (
  (environment='official_nrs' and provider_type='real' and is_simulated=false and exists (
    select 1 from public.nrs_integration_settings s where s.business_id=nrs_submissions.business_id
      and s.environment='official_nrs' and s.provider_type='real' and s.is_official_authorized=true
  )) or (environment <> 'official_nrs' and provider_type='mock' and is_simulated=true)
);
create policy nrs_attempt_select on public.nrs_submission_attempts for select to authenticated using (public.can_access_business(business_id));
create policy nrs_attempt_manage on public.nrs_submission_attempts for all to authenticated using (public.can_manage_business(business_id)) with check (public.can_manage_business(business_id));
create policy nrs_audit_select on public.nrs_audit_events for select to authenticated using (public.can_access_business(business_id));
create policy nrs_audit_manage on public.nrs_audit_events for all to authenticated using (public.can_manage_business(business_id)) with check (
  (environment='official_nrs' and provider_type='real' and is_simulated=false and exists (
    select 1 from public.nrs_integration_settings s where s.business_id=nrs_audit_events.business_id
      and s.environment='official_nrs' and s.provider_type='real' and s.is_official_authorized=true
  )) or (environment <> 'official_nrs' and provider_type='mock' and is_simulated=true)
);
create policy invoices_select on public.invoices for select to authenticated using (public.can_access_business(business_id));
create policy invoices_manage on public.invoices for all to authenticated using (public.can_manage_business(business_id)) with check (public.can_manage_business(business_id));
create policy invoice_items_select on public.invoice_items for select to authenticated using (public.can_access_business(business_id));
create policy invoice_items_manage on public.invoice_items for all to authenticated using (public.can_manage_business(business_id)) with check (
  public.can_manage_business(business_id) and exists (
    select 1 from public.invoices i where i.id=invoice_id and i.business_id=invoice_items.business_id
  )
);

create or replace function public.ensure_nrs_integration_settings()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.nrs_integration_settings(business_id) values (new.id) on conflict (business_id) do nothing;
  return new;
end;
$$;
revoke all on function public.ensure_nrs_integration_settings() from public;
create trigger businesses_initialize_nrs_settings after insert on public.businesses for each row execute function public.ensure_nrs_integration_settings();

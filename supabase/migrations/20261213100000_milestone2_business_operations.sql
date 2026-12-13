-- Milestone 2: customer, catalogue, branch, tax, and invoice configuration foundation

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_type text not null default 'business' check (customer_type in ('business', 'individual')),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  email text check (email is null or char_length(btrim(email)) between 3 and 320),
  phone text,
  tax_identification_number text,
  address text,
  country text not null default 'Nigeria',
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.catalogue_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  item_type text not null check (item_type in ('product', 'service')),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  description text,
  sku text,
  unit text not null default 'item',
  unit_price numeric(14,2) not null default 0 check (unit_price >= 0),
  currency text not null default 'NGN',
  tax_code text,
  taxable boolean not null default true,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  code text,
  address text,
  email text,
  phone text,
  country text not null default 'Nigeria',
  is_head_office boolean not null default false,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_tax_profiles (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  vat_registered boolean not null default false,
  tax_scheme text not null default 'normal' check (tax_scheme in ('normal', 'vat', 'exempt')),
  tax_office text,
  tin text,
  rc_number text,
  legal_address text,
  tax_registration_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invoice_number_configs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  series text not null default 'INV',
  prefix text not null default 'INV-',
  padding integer not null default 6 check (padding between 1 and 12),
  next_number bigint not null default 1 check (next_number >= 1),
  year_reset boolean not null default false,
  reset_year integer,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, series)
);

create table if not exists public.taxes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  code text not null check (char_length(btrim(code)) between 1 and 50),
  tax_type text not null default 'vat' check (tax_type in ('vat', 'withholding', 'levy', 'other')),
  rate numeric(7,4) not null default 0 check (rate >= 0 and rate <= 100),
  description text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, code)
);

create index if not exists customers_business_id_idx on public.customers(business_id);
create index if not exists customers_status_idx on public.customers(status);
create index if not exists catalogue_items_business_id_idx on public.catalogue_items(business_id);
create index if not exists catalogue_items_status_idx on public.catalogue_items(status);
create index if not exists branches_business_id_idx on public.branches(business_id);
create index if not exists branches_status_idx on public.branches(status);
create index if not exists invoice_number_configs_business_id_idx on public.invoice_number_configs(business_id);
create index if not exists taxes_business_id_idx on public.taxes(business_id);

create trigger customers_set_updated_at before update on public.customers
for each row execute function public.set_updated_at();
create trigger catalogue_items_set_updated_at before update on public.catalogue_items
for each row execute function public.set_updated_at();
create trigger branches_set_updated_at before update on public.branches
for each row execute function public.set_updated_at();
create trigger business_tax_profiles_set_updated_at before update on public.business_tax_profiles
for each row execute function public.set_updated_at();
create trigger invoice_number_configs_set_updated_at before update on public.invoice_number_configs
for each row execute function public.set_updated_at();
create trigger taxes_set_updated_at before update on public.taxes
for each row execute function public.set_updated_at();

alter table public.customers enable row level security;
alter table public.catalogue_items enable row level security;
alter table public.branches enable row level security;
alter table public.business_tax_profiles enable row level security;
alter table public.invoice_number_configs enable row level security;
alter table public.taxes enable row level security;

-- Read access follows explicit business membership.
create policy customers_select on public.customers for select to authenticated
using (public.can_access_business(business_id));
create policy customers_insert on public.customers for insert to authenticated
with check (public.can_manage_business_workspace(business_id));
create policy customers_update on public.customers for update to authenticated
using (public.can_manage_business_workspace(business_id))
with check (public.can_manage_business_workspace(business_id));
create policy customers_delete on public.customers for delete to authenticated
using (public.can_manage_business_workspace(business_id));

create policy catalogue_items_select on public.catalogue_items for select to authenticated
using (public.can_access_business(business_id));
create policy catalogue_items_insert on public.catalogue_items for insert to authenticated
with check (public.can_manage_business_workspace(business_id));
create policy catalogue_items_update on public.catalogue_items for update to authenticated
using (public.can_manage_business_workspace(business_id))
with check (public.can_manage_business_workspace(business_id));
create policy catalogue_items_delete on public.catalogue_items for delete to authenticated
using (public.can_manage_business_workspace(business_id));

create policy branches_select on public.branches for select to authenticated
using (public.can_access_business(business_id));
create policy branches_insert on public.branches for insert to authenticated
with check (public.can_manage_business_workspace(business_id));
create policy branches_update on public.branches for update to authenticated
using (public.can_manage_business_workspace(business_id))
with check (public.can_manage_business_workspace(business_id));
create policy branches_delete on public.branches for delete to authenticated
using (public.can_manage_business_workspace(business_id));

create policy business_tax_profiles_select on public.business_tax_profiles for select to authenticated
using (public.can_access_business(business_id));
create policy business_tax_profiles_insert on public.business_tax_profiles for insert to authenticated
with check (public.can_manage_business_workspace(business_id));
create policy business_tax_profiles_update on public.business_tax_profiles for update to authenticated
using (public.can_manage_business_workspace(business_id))
with check (public.can_manage_business_workspace(business_id));
create policy business_tax_profiles_delete on public.business_tax_profiles for delete to authenticated
using (public.can_manage_business_workspace(business_id));

create policy invoice_number_configs_select on public.invoice_number_configs for select to authenticated
using (public.can_access_business(business_id));
create policy invoice_number_configs_insert on public.invoice_number_configs for insert to authenticated
with check (public.can_manage_business_workspace(business_id));
create policy invoice_number_configs_update on public.invoice_number_configs for update to authenticated
using (public.can_manage_business_workspace(business_id))
with check (public.can_manage_business_workspace(business_id));
create policy invoice_number_configs_delete on public.invoice_number_configs for delete to authenticated
using (public.can_manage_business_workspace(business_id));

create policy taxes_select on public.taxes for select to authenticated
using (public.can_access_business(business_id));
create policy taxes_insert on public.taxes for insert to authenticated
with check (public.can_manage_business_workspace(business_id));
create policy taxes_update on public.taxes for update to authenticated
using (public.can_manage_business_workspace(business_id))
with check (public.can_manage_business_workspace(business_id));
create policy taxes_delete on public.taxes for delete to authenticated
using (public.can_manage_business_workspace(business_id));

-- Seed a default invoice configuration and Nigeria VAT tax for new businesses.
create or replace function public.initialize_business_operations()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.business_tax_profiles(business_id, tin, rc_number, legal_address)
  values (new.id, new.tax_identification_number, new.registration_number, new.address)
  on conflict (business_id) do nothing;

  insert into public.invoice_number_configs(business_id, series, prefix, padding, next_number, year_reset)
  values (new.id, 'INV', 'INV-', 6, 1, false)
  on conflict (business_id, series) do nothing;

  insert into public.taxes(business_id, name, code, tax_type, rate, description)
  values (new.id, 'Nigeria VAT', 'VAT-NG-7.5', 'vat', 7.5000, 'Standard Nigerian VAT rate')
  on conflict (business_id, code) do nothing;

  return new;
end;
$$;

revoke all on function public.initialize_business_operations() from public;
create trigger businesses_initialize_operations
after insert on public.businesses
for each row execute function public.initialize_business_operations();

-- Reserve next numbers safely; invoice creation will call this in a later milestone.
create or replace function public.reserve_invoice_number(p_business_id uuid, p_series text default 'INV')
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  cfg public.invoice_number_configs;
  year_part text;
  output text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not public.can_access_business(p_business_id) then
    raise exception 'Not authorized to access this business' using errcode = '42501';
  end if;

  select * into cfg
  from public.invoice_number_configs
  where business_id = p_business_id and series = p_series and active = true
  for update;

  if cfg.id is null then
    raise exception 'No active invoice number configuration found' using errcode = 'P0002';
  end if;

  if cfg.year_reset and (cfg.reset_year is distinct from extract(year from now())::integer) then
    cfg.next_number := 1;
  end if;

  year_part := case when cfg.year_reset then '-' || extract(year from now())::text else '' end;
  output := cfg.prefix || lpad(cfg.next_number::text, cfg.padding, '0') || year_part;

  update public.invoice_number_configs
  set next_number = cfg.next_number + 1,
      reset_year = case when cfg.year_reset then extract(year from now())::integer else cfg.reset_year end
  where id = cfg.id;

  return output;
end;
$$;

revoke all on function public.reserve_invoice_number(uuid, text) from public;
grant execute on function public.reserve_invoice_number(uuid, text) to authenticated;

create or replace function public.validate_business_tax_profile(p_business_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile public.business_tax_profiles;
  errors text[] := array[]::text[];
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not public.can_access_business(p_business_id) then
    raise exception 'Not authorized to access this business' using errcode = '42501';
  end if;

  select * into profile from public.business_tax_profiles where business_id = p_business_id;
  if profile.business_id is null then
    return jsonb_build_object('valid', false, 'errors', jsonb_build_array('Tax profile has not been configured'));
  end if;

  if profile.tax_scheme = 'vat' and coalesce(profile.vat_registered, false) = false then
    errors := array_append(errors, 'VAT tax scheme requires VAT registration');
  end if;
  if profile.vat_registered and char_length(btrim(coalesce(profile.tin, ''))) < 5 then
    errors := array_append(errors, 'A valid Tax Identification Number is required when VAT registered');
  end if;
  if profile.vat_registered and char_length(btrim(coalesce(profile.legal_address, ''))) < 5 then
    errors := array_append(errors, 'A valid legal address is required for VAT registration');
  end if;

  return jsonb_build_object('valid', cardinality(errors) = 0, 'errors', to_jsonb(errors));
end;
$$;

revoke all on function public.validate_business_tax_profile(uuid) from public;
grant execute on function public.validate_business_tax_profile(uuid) to authenticated;

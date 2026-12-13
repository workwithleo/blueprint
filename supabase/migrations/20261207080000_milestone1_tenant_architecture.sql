create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  slug text unique check (slug is null or char_length(btrim(slug)) between 2 and 120),
  owner_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  status text not null default 'active' check (status in ('invited', 'active', 'suspended')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  legal_name text not null check (char_length(btrim(legal_name)) between 1 and 200),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 200),
  registration_number text,
  tax_identification_number text,
  address text,
  contact_email text,
  contact_phone text,
  country text not null default 'Nigeria',
  currency text not null default 'NGN',
  status text not null default 'active' check (status in ('active', 'suspended', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_members (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  status text not null default 'active' check (status in ('invited', 'active', 'suspended')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (business_id, user_id)
);

create index if not exists workspace_members_user_id_idx on public.workspace_members(user_id);
create index if not exists workspace_members_workspace_id_idx on public.workspace_members(workspace_id);
create index if not exists businesses_workspace_id_idx on public.businesses(workspace_id);
create index if not exists businesses_status_idx on public.businesses(status);
create index if not exists business_members_user_id_idx on public.business_members(user_id);
create index if not exists business_members_business_id_idx on public.business_members(business_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger workspaces_set_updated_at before update on public.workspaces
for each row execute function public.set_updated_at();
create trigger workspace_members_set_updated_at before update on public.workspace_members
for each row execute function public.set_updated_at();
create trigger businesses_set_updated_at before update on public.businesses
for each row execute function public.set_updated_at();
create trigger business_members_set_updated_at before update on public.business_members
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', null));
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;
grant execute on function public.handle_new_user() to authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  ) or exists (
    select 1
    from public.workspaces w
    where w.id = p_workspace_id
      and w.owner_id = auth.uid()
  );
$$;

create or replace function public.is_workspace_owner(p_workspace_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.workspaces w
    where w.id = p_workspace_id and w.owner_id = auth.uid()
  );
$$;

create or replace function public.can_manage_workspace(p_workspace_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select public.is_workspace_owner(p_workspace_id)
    or exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = p_workspace_id
        and wm.user_id = auth.uid()
        and wm.status = 'active'
        and wm.role in ('owner', 'admin')
    );
$$;

create or replace function public.can_access_business(p_business_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.business_members bm
    where bm.business_id = p_business_id
      and bm.user_id = auth.uid()
      and bm.status = 'active'
  );
$$;

create or replace function public.can_manage_business(p_business_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.business_members bm
    where bm.business_id = p_business_id
      and bm.user_id = auth.uid()
      and bm.status = 'active'
      and bm.role in ('owner', 'admin')
  );
$$;

create or replace function public.can_manage_business_workspace(p_business_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id = p_business_id
      and public.can_manage_workspace(b.workspace_id)
  );
$$;

revoke all on function public.is_workspace_member(uuid) from public;
revoke all on function public.is_workspace_owner(uuid) from public;
revoke all on function public.can_manage_workspace(uuid) from public;
revoke all on function public.can_access_business(uuid) from public;
revoke all on function public.can_manage_business(uuid) from public;
revoke all on function public.can_manage_business_workspace(uuid) from public;

grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.can_manage_workspace(uuid) to authenticated;
grant execute on function public.is_workspace_owner(uuid) to authenticated;
grant execute on function public.can_access_business(uuid) to authenticated;
grant execute on function public.can_manage_business(uuid) to authenticated;
grant execute on function public.can_manage_business_workspace(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;

create policy profiles_select_own on public.profiles
for select to authenticated using (id = auth.uid());
create policy profiles_insert_own on public.profiles
for insert to authenticated with check (id = auth.uid());
create policy profiles_update_own on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy workspaces_select_member on public.workspaces
for select to authenticated using (
  public.is_workspace_member(id)
);
create policy workspaces_insert_owner on public.workspaces
for insert to authenticated with check (owner_id = auth.uid());
create policy workspaces_update_manager on public.workspaces
for update to authenticated using (public.can_manage_workspace(id))
with check (public.can_manage_workspace(id));
create policy workspaces_delete_owner on public.workspaces
for delete to authenticated using (public.is_workspace_owner(id));

create policy workspace_members_select on public.workspace_members
for select to authenticated using (
  public.is_workspace_member(workspace_id)
);
create policy workspace_members_insert_manager on public.workspace_members
for insert to authenticated with check (
  public.can_manage_workspace(workspace_id)
);
create policy workspace_members_update_manager on public.workspace_members
for update to authenticated using (public.can_manage_workspace(workspace_id))
with check (public.can_manage_workspace(workspace_id));
create policy workspace_members_delete_manager on public.workspace_members
for delete to authenticated using (public.can_manage_workspace(workspace_id));

create policy businesses_select_member on public.businesses
for select to authenticated using (
  public.can_access_business(id)
);
create policy businesses_insert_workspace_manager on public.businesses
for insert to authenticated with check (
  public.can_manage_workspace(workspace_id)
);
create policy businesses_update_workspace_manager on public.businesses
for update to authenticated using (public.can_manage_workspace(workspace_id))
with check (public.can_manage_workspace(workspace_id));
create policy businesses_delete_workspace_manager on public.businesses
for delete to authenticated using (public.can_manage_workspace(workspace_id));

create policy business_members_select on public.business_members
for select to authenticated using (
  public.can_manage_business_workspace(business_id)
  or public.can_access_business(business_id)
);
create policy business_members_insert_manager on public.business_members
for insert to authenticated with check (
  public.can_manage_business_workspace(business_id)
  or public.can_manage_business(business_id)
);
create policy business_members_update_manager on public.business_members
for update to authenticated using (
  public.can_manage_business_workspace(business_id)
  or public.can_manage_business(business_id)
)
with check (
  public.can_manage_business_workspace(business_id)
  or public.can_manage_business(business_id)
);
create policy business_members_delete_manager on public.business_members
for delete to authenticated using (
  public.can_manage_business_workspace(business_id)
  or public.can_manage_business(business_id)
);

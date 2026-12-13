create or replace function public.create_business(
  p_workspace_id uuid,
  p_legal_name text,
  p_display_name text,
  p_registration_number text default null,
  p_tax_identification_number text default null,
  p_address text default null,
  p_contact_email text default null,
  p_contact_phone text default null,
  p_country text default 'Nigeria',
  p_currency text default 'NGN'
)
returns public.businesses
language plpgsql
security definer
set search_path = ''
as $$
declare
  authenticated_user_id uuid := auth.uid();
  created_business public.businesses;
begin
  if authenticated_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not public.can_manage_workspace(p_workspace_id) then
    raise exception 'Not authorized to manage this workspace' using errcode = '42501';
  end if;

  if p_legal_name is null or char_length(btrim(p_legal_name)) < 1 or char_length(btrim(p_legal_name)) > 200 then
    raise exception 'Legal business name must be between 1 and 200 characters' using errcode = '22023';
  end if;

  if p_display_name is null or char_length(btrim(p_display_name)) < 1 or char_length(btrim(p_display_name)) > 200 then
    raise exception 'Display name must be between 1 and 200 characters' using errcode = '22023';
  end if;

  insert into public.businesses(
    workspace_id,
    legal_name,
    display_name,
    registration_number,
    tax_identification_number,
    address,
    contact_email,
    contact_phone,
    country,
    currency,
    status
  ) values (
    p_workspace_id,
    btrim(p_legal_name),
    btrim(p_display_name),
    nullif(btrim(p_registration_number), ''),
    nullif(btrim(p_tax_identification_number), ''),
    nullif(btrim(p_address), ''),
    nullif(btrim(p_contact_email), ''),
    nullif(btrim(p_contact_phone), ''),
    coalesce(nullif(btrim(p_country), ''), 'Nigeria'),
    coalesce(nullif(btrim(p_currency), ''), 'NGN'),
    'active'
  ) returning * into created_business;

  insert into public.business_members(
    business_id,
    user_id,
    role,
    status
  ) values (
    created_business.id,
    authenticated_user_id,
    'owner',
    'active'
  );

  return created_business;
end;
$$;

revoke all on function public.create_business(uuid, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.create_business(uuid, text, text, text, text, text, text, text, text, text) to authenticated;

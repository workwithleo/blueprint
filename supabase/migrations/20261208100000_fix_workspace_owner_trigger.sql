create or replace function public.assign_workspace_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  authenticated_user_id uuid := auth.uid();
begin
  if authenticated_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  new.owner_id := authenticated_user_id;
  return new;
end;
$$;

revoke all on function public.assign_workspace_owner() from public;
grant execute on function public.assign_workspace_owner() to authenticated;
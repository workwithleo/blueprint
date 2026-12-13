create or replace function public.assign_workspace_owner()
returns trigger
language plpgsql
security definer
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
revoke all on function public.assign_workspace_owner() from authenticated;

drop trigger if exists workspaces_assign_owner on public.workspaces;
create trigger workspaces_assign_owner
before insert on public.workspaces
for each row execute function public.assign_workspace_owner();

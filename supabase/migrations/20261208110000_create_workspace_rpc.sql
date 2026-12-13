create or replace function public.create_workspace(p_name text, p_slug text default null)
returns public.workspaces
language plpgsql
security definer
set search_path = ''
as $$
declare
  authenticated_user_id uuid := auth.uid();
  created_workspace public.workspaces;
begin
  if authenticated_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_name is null or char_length(btrim(p_name)) < 1 or char_length(btrim(p_name)) > 120 then
    raise exception 'Workspace name must be between 1 and 120 characters' using errcode = '22023';
  end if;

  if p_slug is not null and char_length(btrim(p_slug)) not between 2 and 120 then
    raise exception 'Workspace slug must be between 2 and 120 characters' using errcode = '22023';
  end if;

  insert into public.workspaces(name, slug, owner_id)
  values (btrim(p_name), nullif(btrim(p_slug), ''), authenticated_user_id)
  returning * into created_workspace;

  insert into public.workspace_members(workspace_id, user_id, role, status)
  values (created_workspace.id, authenticated_user_id, 'owner', 'active');

  return created_workspace;
end;
$$;

revoke all on function public.create_workspace(text, text) from public;
grant execute on function public.create_workspace(text, text) to authenticated;

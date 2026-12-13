begin;
create extension if not exists pgtap;

select plan(12);

-- Test identities
insert into auth.users(id, email) values
  ('10000000-0000-4000-8000-000000000001', 'owner@example.com'),
  ('10000000-0000-4000-8000-000000000002', 'member@example.com'),
  ('10000000-0000-4000-8000-000000000003', 'other@example.com')
  on conflict (id) do nothing;

set local role authenticated;
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000001';

insert into public.workspaces(id, name, owner_id)
values ('20000000-0000-4000-8000-000000000001', 'Owner Workspace', '10000000-0000-4000-8000-000000000001');
insert into public.workspace_members(workspace_id, user_id, role, status)
values ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'owner', 'active');

insert into public.workspaces(id, name, owner_id)
values ('20000000-0000-4000-8000-000000000002', 'Second Workspace', '10000000-0000-4000-8000-000000000001');
insert into public.workspace_members(workspace_id, user_id, role, status)
values ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'owner', 'active');

insert into public.businesses(id, workspace_id, legal_name, display_name)
values ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Allowed Ltd', 'Allowed');
insert into public.business_members(business_id, user_id, role, status)
values ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'owner', 'active');

insert into public.businesses(id, workspace_id, legal_name, display_name)
values ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'Denied Ltd', 'Denied');

insert into public.workspace_members(workspace_id, user_id, role, status)
values ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'member', 'active');

select is((select count(*)::integer from public.workspaces), 2, 'workspace owner can list owned workspaces');
select is((select count(*)::integer from public.businesses), 1, 'owner has access only to the explicitly assigned first business');

set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000002';
select is((select count(*)::integer from public.workspace_members where workspace_id = '20000000-0000-4000-8000-000000000001'), 2, 'workspace member can read workspace membership');
select is((select count(*)::integer from public.businesses), 0, 'workspace membership does not grant business access');

insert into public.business_members(business_id, user_id, role, status)
values ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'member', 'active')
on conflict do nothing;
-- The workspace member must not be able to assign business access without business/workspace manager rights.
select is((select count(*)::integer from public.business_members where business_id = '30000000-0000-4000-8000-000000000001' and user_id = '10000000-0000-4000-8000-000000000002'), 0, 'ordinary member cannot grant business membership');

set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000003';
select is((select count(*)::integer from public.workspaces), 0, 'cross-workspace user cannot list private workspaces');
select is((select count(*)::integer from public.businesses), 0, 'cross-workspace user cannot list private businesses');
select is((select count(*)::integer from public.business_members), 0, 'cross-workspace user cannot list business members');

-- Return to owner and verify separate businesses stay isolated.
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000001';
insert into public.business_members(business_id, user_id, role, status)
values ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'member', 'active');
select is((select count(*)::integer from public.businesses where id = '30000000-0000-4000-8000-000000000002'), 1, 'workspace owner can access businesses only after selecting the explicit workspace record');

set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000002';
select is((select count(*)::integer from public.businesses), 1, 'business membership grants access to exactly the assigned business');
select is((select count(*)::integer from public.businesses where id = '30000000-0000-4000-8000-000000000002'), 1, 'assigned business remains accessible independently');

select throws_ok(
  $$insert into public.business_members(business_id, user_id, role, status)
    values ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'member', 'active')$$,
  '42501',
  'new row violates row-level security policy',
  'ordinary workspace member cannot grant business membership'
);
select is((select count(*)::integer from public.business_members where business_id = '30000000-0000-4000-8000-000000000001' and user_id = '10000000-0000-4000-8000-000000000002'), 0, 'unauthorized member remains absent');

select * from finish();
rollback;

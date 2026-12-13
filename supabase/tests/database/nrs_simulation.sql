begin;
create extension if not exists pgtap;
select plan(8);

insert into auth.users(id,email) values
 ('40000000-0000-4000-8000-000000000001','nrs-owner@example.com'),
 ('40000000-0000-4000-8000-000000000002','nrs-other@example.com') on conflict (id) do nothing;

set local role authenticated;
set local "request.jwt.claim.sub" = '40000000-0000-4000-8000-000000000001';
insert into public.workspaces(id,name,owner_id) values ('41000000-0000-4000-8000-000000000001','NRS Workspace','40000000-0000-4000-8000-000000000001');
insert into public.workspace_members(workspace_id,user_id,role,status) values ('41000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','owner','active');
insert into public.businesses(id,workspace_id,legal_name,display_name) values ('42000000-0000-4000-8000-000000000001','41000000-0000-4000-8000-000000000001','NRS Test Ltd','NRS Test');
insert into public.business_members(business_id,user_id,role,status) values ('42000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','owner','active');

select is((select count(*)::integer from public.nrs_integration_settings where business_id='42000000-0000-4000-8000-000000000001'),1,'business gets default NRS settings');
select is((select environment from public.nrs_integration_settings where business_id='42000000-0000-4000-8000-000000000001'),'simulation','simulation is default');
insert into public.nrs_test_taxpayers(business_id,name,tin,environment,is_simulated,registration_status)
values ('42000000-0000-4000-8000-000000000001','Test Taxpayer','TEST-TIN-001','simulation',true,'registered');
select is((select count(*)::integer from public.nrs_test_taxpayers where business_id='42000000-0000-4000-8000-000000000001'),1,'owner can create simulated taxpayer');

set local "request.jwt.claim.sub" = '40000000-0000-4000-8000-000000000002';
select is((select count(*)::integer from public.nrs_test_taxpayers),'0','cross-tenant user cannot read taxpayers');
select is((select count(*)::integer from public.nrs_submissions),'0','cross-tenant user cannot read submissions');

set local "request.jwt.claim.sub" = '40000000-0000-4000-8000-000000000001';
select throws_ok(
 $$insert into public.nrs_submissions(business_id,environment,provider_type,scenario,status,is_simulated,simulated_response)
   values ('42000000-0000-4000-8000-000000000001','official_nrs','mock','submission_accepted','accepted',true,'{"label":"SIMULATED"}'::jsonb)$$,
 '23514','new row for relation "nrs_submissions" violates check constraint "nrs_submission_environment_provider"','mock data cannot enter official provider records');

select throws_ok(
 $$insert into public.nrs_submissions(business_id,environment,provider_type,scenario,status,is_simulated,simulated_response)
   values ('42000000-0000-4000-8000-000000000001','official_nrs','real','submission_accepted','accepted',false,'{}'::jsonb)$$,
 '42501','new row violates row-level security policy','unauthorized official data is blocked');

select * from finish();
rollback;

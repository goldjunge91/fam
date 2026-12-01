-- Review R1: prepare_account_deletion muss den Solo-Haushalt auch dann
-- loeschen, wenn Zeitversion und Household-Evidence an der Cascade haengen.
begin;
\ir helpers.sql
select plan(2);

select tests.as_postgres();
select tests.create_user('a9100000-0000-4000-8000-000000000001', 'r1-solo@fam.test');
select tests.authenticate_as('a9100000-0000-4000-8000-000000000001');
select public.create_household('Solo R1') as hid_r1 \gset

select tests.as_postgres();
insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
) values (:'hid_r1', 'UTC', now() - interval '1 day', 1);
insert into public.gamification_household_evidence (
  household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  :'hid_r1', 'a9100000-0000-4000-8000-000000000001', 'cooking_session_completed', 1,
  'c9100000-0000-4000-8000-000000000001', 'c9100000-0000-4000-8000-000000000002',
  'complete', now(), current_date, 1, '{}'::jsonb
);

select tests.authenticate_as('a9100000-0000-4000-8000-000000000001');
select lives_ok(
  $$ select public.prepare_account_deletion() $$,
  'prepare_account_deletion loescht den Solo-Haushalt trotz Zeitversion und Evidence'
);

select tests.as_postgres();
select is(
  (select count(*)::int from public.households where id = :'hid_r1'),
  0,
  'der Solo-Haushalt mit Zeitversion und Evidence ist geloescht'
);

select * from finish();
rollback;

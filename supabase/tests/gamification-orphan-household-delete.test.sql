-- Task 17.4a (Integration): der Austritt des letzten Mitglieds loest
-- delete_orphaned_household aus. Der Cascade-Delete muss die append-only-
-- Guards oeffnen (R1-Muster aus prepare_account_deletion) — sonst scheitert
-- der letzte Austritt mit 55000 an Zeitversion oder Household-Evidence.
\ir helpers.sql
begin;
select plan(2);

select tests.as_postgres();
select tests.create_user('a9200000-0000-4000-8000-000000000001', 'orphan-leave@fam.test');
select tests.authenticate_as('a9200000-0000-4000-8000-000000000001');
select public.create_household('Orphan Haushalt') as hid_orphan \gset

select tests.as_postgres();
insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
) values (:'hid_orphan', 'UTC', now() - interval '1 day', 1);
insert into public.gamification_household_evidence (
  household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  :'hid_orphan', 'a9200000-0000-4000-8000-000000000001', 'cooking_session_completed', 1,
  'c9200000-0000-4000-8000-000000000001', 'c9200000-0000-4000-8000-000000000002',
  'complete', now(), current_date, 1, '{}'::jsonb
);

select tests.authenticate_as('a9200000-0000-4000-8000-000000000001');
select lives_ok(
  $$ delete from public.household_members
     where household_id = (select id from public.households where name = 'Orphan Haushalt')
       and user_id = 'a9200000-0000-4000-8000-000000000001' $$,
  'der Austritt des letzten Mitglieds laeuft trotz Zeitversion und Evidence durch'
);

select tests.as_postgres();
select is(
  (select count(*)::int from public.households where id = :'hid_orphan'),
  0,
  'der verwaiste Haushalt ist ueber die Cascade geloescht'
);

select * from finish();
rollback;

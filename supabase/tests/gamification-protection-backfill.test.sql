-- Legacy protection rows are imported once and never become new grants.
begin;
\ir helpers.sql
select plan(2);

select tests.create_user('ad800000-0000-4000-8000-000000000003', 'protection-backfill@fam.test');

insert into public.gamification_protection_days (
  owner_account_id, domain_day, state
) values (
  'ad800000-0000-4000-8000-000000000003', current_date - 2, 'protected'
);
select private.backfill_gamification_protection_grants(
  'ad800000-0000-4000-8000-000000000003', 'UTC'
);

select is(
  (select count(*)::integer
   from public.gamification_protection_grants
   where owner_account_id = 'ad800000-0000-4000-8000-000000000003'
     and source_type = 'legacy_protection'),
  1,
  'bestehende Schutz-Tage werden beim ersten Fold importiert'
);

insert into public.gamification_protection_days (
  owner_account_id, domain_day, state
) values (
  'ad800000-0000-4000-8000-000000000003', current_date - 1, 'protected'
);
select private.backfill_gamification_protection_grants(
  'ad800000-0000-4000-8000-000000000003', 'UTC'
);

select is(
  (select count(*)::integer
   from public.gamification_protection_grants
   where owner_account_id = 'ad800000-0000-4000-8000-000000000003'
     and source_type = 'legacy_protection'),
  1,
  'spaeter erzeugte Schutz-Tage werden nicht als neue Grants importiert'
);

select * from finish();
rollback;

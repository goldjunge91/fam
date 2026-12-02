-- fam-eckr: hourly catch-up job across active household timezones.
begin;
\ir helpers.sql
select no_plan();
select tests.as_postgres();

select ok(
  exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron'),
  'pg_cron is enabled'
);
select is(
  (select count(*)::integer
   from cron.job
   where jobname = 'gamification-household-weekly-set'
     and schedule = '0 * * * *'
     and active),
  1,
  'one hourly weekly-set job is scheduled'
);
select ok(
  (select position(
     'private.generate_gamification_household_weekly_sets' in command
   ) > 0
   from cron.job
   where jobname = 'gamification-household-weekly-set'),
  'the scheduled command runs the household generator'
);

select tests.create_user(
  'a9700000-0000-4000-8000-000000000021',
  'gamification-cron@example.invalid'
);
insert into public.households (id, name, created_by)
values
  ('c9700000-0000-4000-8000-000000000021', 'UTC Weekly', 'a9700000-0000-4000-8000-000000000021'),
  ('c9700000-0000-4000-8000-000000000022', 'Berlin Weekly', 'a9700000-0000-4000-8000-000000000021'),
  ('c9700000-0000-4000-8000-000000000023', 'Disabled Weekly', 'a9700000-0000-4000-8000-000000000021');
insert into public.household_members (household_id, user_id, role)
values
  ('c9700000-0000-4000-8000-000000000021', 'a9700000-0000-4000-8000-000000000021', 'admin'),
  ('c9700000-0000-4000-8000-000000000022', 'a9700000-0000-4000-8000-000000000021', 'admin'),
  ('c9700000-0000-4000-8000-000000000023', 'a9700000-0000-4000-8000-000000000021', 'admin');
insert into public.gamification_household_participation (
  owner_account_id, household_id, state, participation_revision
)
values
  ('a9700000-0000-4000-8000-000000000021', 'c9700000-0000-4000-8000-000000000021', 'enabled', 1),
  ('a9700000-0000-4000-8000-000000000021', 'c9700000-0000-4000-8000-000000000022', 'enabled', 1),
  ('a9700000-0000-4000-8000-000000000021', 'c9700000-0000-4000-8000-000000000023', 'disabled', 1);
insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
)
values
  ('c9700000-0000-4000-8000-000000000021', 'UTC', now() - interval '1 day', 1),
  ('c9700000-0000-4000-8000-000000000022', 'Europe/Berlin', now() - interval '1 day', 1),
  ('c9700000-0000-4000-8000-000000000023', 'UTC', now() - interval '1 day', 1);

select is(
  private.generate_gamification_household_weekly_sets(now()),
  (select count(*)::integer * 3
   from public.gamification_household_participation
   where state = 'enabled'),
  'the cron entrypoint creates sets for all enabled households'
);
select ok(
  (select bool_and(
    start_at = date_trunc(
      'week', (now() at time zone timezone_name)::date::timestamp
    ) at time zone timezone_name
    and end_at = (date_trunc(
      'week', (now() at time zone timezone_name)::date::timestamp
    ) + interval '7 days') at time zone timezone_name
  )
   from public.gamification_household_challenge_instances
   where household_id in (
     'c9700000-0000-4000-8000-000000000021',
     'c9700000-0000-4000-8000-000000000022'
   )
     and definition_id like 'household-week-%'),
  'each set uses its household local week boundaries'
);
select is(
  private.generate_gamification_household_weekly_sets(now()),
  (select count(*)::integer * 3
   from public.gamification_household_participation
   where state = 'enabled'),
  'a catch-up double run returns existing sets for all enabled households'
);
select is(
  (select count(*)::integer
   from public.gamification_household_challenge_instances
   where household_id in (
     'c9700000-0000-4000-8000-000000000021',
     'c9700000-0000-4000-8000-000000000022'
   )
     and definition_id like 'household-week-%'),
  6,
  'a double run creates no duplicate instances'
);

select * from finish();
rollback;

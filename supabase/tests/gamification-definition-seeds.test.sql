-- fam-cdj6: seeded household challenges and achievement stages.
begin;
\ir helpers.sql
select no_plan();
select tests.as_postgres();

select is(
  (select count(*)::integer
   from public.gamification_household_challenge_definitions_v),
  9,
  'the six weekly and three starter definitions are published'
);
select is(
  (select count(*)::integer from public.gamification_private_challenge_definitions_v),
  0,
  'the seed publishes no private challenge definitions'
);
select is(
  (select allowed_source_types
   from public.gamification_household_challenge_definitions_v
   where definition_id = 'household-week-rescue'),
  array['inventory_consumed']::text[],
  'the rescue definition accepts only consumption'
);
select is(
  (select allowed_source_types
   from public.gamification_household_challenge_definitions_v
   where definition_id = 'household-week-zero-waste'),
  array['inventory_consumed', 'inventory_wasted']::text[],
  'zero-waste accepts consumption and waste'
);
select is(
  (select array_agg(threshold order by threshold)
   from public.gamification_achievement_definitions_v
   where definition_id like 'household-helper-%'),
  array[10, 25, 50],
  'all household-helper stages are published'
);
select is(
  (select array_agg(threshold order by threshold)
   from public.gamification_achievement_definitions_v
   where definition_id like 'meal-logger-%'),
  array[7, 14, 30],
  'meal-logger stages match the achievement design'
);

select tests.create_user(
  'a9700000-0000-4000-8000-000000000011',
  'gamification-seed@example.invalid'
);
insert into public.households (id, name, created_by)
values (
  'c9700000-0000-4000-8000-000000000011',
  'Seeded Challenges',
  'a9700000-0000-4000-8000-000000000011'
);
insert into public.household_members (household_id, user_id, role)
values (
  'c9700000-0000-4000-8000-000000000011',
  'a9700000-0000-4000-8000-000000000011',
  'admin'
);
insert into public.gamification_household_participation (
  owner_account_id, household_id, state, participation_revision
)
values (
  'a9700000-0000-4000-8000-000000000011',
  'c9700000-0000-4000-8000-000000000011',
  'enabled',
  1
);
insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
)
values (
  'c9700000-0000-4000-8000-000000000011',
  'UTC',
  now() - interval '1 day',
  1
);

select private.ensure_gamification_household_challenge_instances(
  'c9700000-0000-4000-8000-000000000011'
);

select is(
  (select count(*)::integer
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000011'),
  6,
  'ensure creates three weekly and three starter household instances'
);
select is(
  (select count(*)::integer
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000011'
     and state = 'active'),
  6,
  'all weekly and starter challenges start active'
);
update public.gamification_household_challenge_instances
set state = 'available'
where household_id = 'c9700000-0000-4000-8000-000000000011'
  and definition_id = 'household-starter-first-shopping';
select private.ensure_gamification_household_challenge_instances(
  'c9700000-0000-4000-8000-000000000011'
);
select tests.authenticate_as('a9700000-0000-4000-8000-000000000011');
select is(
  public.apply_gamification_command(
    'd9700000-0000-4000-8000-000000000011',
    jsonb_build_object(
      'kind', 'household_challenge.activate',
      'instanceId', (
        select id::text
        from public.gamification_household_challenge_instances
        where household_id = 'c9700000-0000-4000-8000-000000000011'
          and definition_id = 'household-starter-first-shopping'
      )
    )
  ) ->> 'resultCode',
  'accepted',
  'a stale activate retry succeeds when the challenge already runs'
);
select tests.as_postgres();
select is(
  (select count(*)::integer
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000011'
     and state = 'active'),
  6,
  'ensure activates legacy available instances without duplicating them'
);
select is(
  (select count(*)::integer
   from public.gamification_private_challenge_instances
   where owner_account_id = 'a9700000-0000-4000-8000-000000000011'),
  0,
  'ensure creates no private challenge instances'
);

select tests.authenticate_as('a9700000-0000-4000-8000-000000000011');
select is(
  public.apply_gamification_command(
    'd9700000-0000-4000-8000-000000000012',
    jsonb_build_object(
      'kind', 'household_challenge.cancel',
      'instanceId', (
        select id::text
        from public.gamification_household_challenge_instances
        where household_id = 'c9700000-0000-4000-8000-000000000011'
          and definition_id = 'household-starter-first-shopping'
      )
    )
  ) ->> 'resultCode',
  'accepted',
  'a stale cancel retry succeeds under the always-active challenge contract'
);
select tests.as_postgres();
select is(
  (select state
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000011'
     and definition_id = 'household-starter-first-shopping'),
  'active',
  'a stale cancel retry leaves the challenge active'
);

select * from finish();
rollback;

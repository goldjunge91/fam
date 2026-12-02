-- fam-ukdy: composition, rotation, local week bounds, frozen targets and folds.
begin;
\ir helpers.sql
select no_plan();
select tests.as_postgres();

select tests.create_user('a9700000-0000-4000-8000-000000000001', 'weekly-admin@example.invalid');

insert into public.households (id, name, created_by)
values
  ('c9700000-0000-4000-8000-000000000001', 'Weekly Rescue', 'a9700000-0000-4000-8000-000000000001'),
  ('c9700000-0000-4000-8000-000000000002', 'Weekly Rotation', 'a9700000-0000-4000-8000-000000000001'),
  ('c9700000-0000-4000-8000-000000000003', 'Weekly Disabled', 'a9700000-0000-4000-8000-000000000001'),
  ('c9700000-0000-4000-8000-000000000004', 'Weekly Zero Waste', 'a9700000-0000-4000-8000-000000000001');

insert into public.household_members (household_id, user_id, role)
values
  ('c9700000-0000-4000-8000-000000000001', 'a9700000-0000-4000-8000-000000000001', 'admin'),
  ('c9700000-0000-4000-8000-000000000002', 'a9700000-0000-4000-8000-000000000001', 'admin'),
  ('c9700000-0000-4000-8000-000000000003', 'a9700000-0000-4000-8000-000000000001', 'admin'),
  ('c9700000-0000-4000-8000-000000000004', 'a9700000-0000-4000-8000-000000000001', 'admin');

insert into public.gamification_household_participation (
  owner_account_id, household_id, state, participation_revision
)
values
  ('a9700000-0000-4000-8000-000000000001', 'c9700000-0000-4000-8000-000000000001', 'enabled', 1),
  ('a9700000-0000-4000-8000-000000000001', 'c9700000-0000-4000-8000-000000000002', 'enabled', 1),
  ('a9700000-0000-4000-8000-000000000001', 'c9700000-0000-4000-8000-000000000003', 'disabled', 1),
  ('a9700000-0000-4000-8000-000000000001', 'c9700000-0000-4000-8000-000000000004', 'enabled', 1);

insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
)
values
  ('c9700000-0000-4000-8000-000000000001', 'Europe/Berlin', '2025-01-01 00:00:00+00', 1),
  ('c9700000-0000-4000-8000-000000000002', 'UTC', '2025-01-01 00:00:00+00', 1),
  ('c9700000-0000-4000-8000-000000000003', 'UTC', '2025-01-01 00:00:00+00', 1),
  ('c9700000-0000-4000-8000-000000000004', 'UTC', '2025-01-01 00:00:00+00', 1);

insert into public.gamification_household_challenge_definitions (
  definition_id, definition_version, allowed_source_types, target, unit, rule_payload
)
values
  ('household-week-rescue', 1, array['inventory_consumed'], 1, 'active_outcomes', '{"weeklySlot":"rescue"}'),
  ('household-week-cooking', 1, array['cooking_session_completed'], 3, 'active_outcomes', '{}'),
  ('household-week-consumption', 1, array['inventory_consumed'], 3, 'active_outcomes', '{}'),
  ('household-week-plan', 1, array['meal_plan_completed'], 3, 'active_outcomes', '{}'),
  ('household-week-shopping', 1, array['shopping_run_completed'], 3, 'active_outcomes', '{}'),
  ('household-week-zero-waste', 1, array['inventory_consumed', 'inventory_wasted'], 1, 'active_outcomes', '{"weeklySlot":"zero_waste"}')
on conflict (definition_id, definition_version) do nothing;

insert into public.gamification_household_activity_tiers (
  household_id, source_type, valid_month, tier, target, weekly_average
)
select household.household_id, source.source_type, '2027-02-01', 'aktiv', 5, 4
from (values
  ('c9700000-0000-4000-8000-000000000001'::uuid),
  ('c9700000-0000-4000-8000-000000000002'::uuid)
) as household(household_id)
cross join (values
  ('cooking_session_completed'::text),
  ('shopping_run_completed'::text),
  ('meal_plan_completed'::text),
  ('inventory_consumed'::text),
  ('recipe_contributed'::text)
) as source(source_type);

insert into public.fridge_items (
  id, household_id, name, quantity, unit, expiry_date, deleted_at
)
values
  ('e9700000-0000-4000-8000-000000000001', 'c9700000-0000-4000-8000-000000000001', 'Item 1', 1000, 'piece', '2027-02-02', null),
  ('e9700000-0000-4000-8000-000000000002', 'c9700000-0000-4000-8000-000000000001', 'Item 2', 1000, 'piece', '2027-02-03', null),
  ('e9700000-0000-4000-8000-000000000003', 'c9700000-0000-4000-8000-000000000001', 'Item 3', 1000, 'piece', '2027-02-04', null),
  ('e9700000-0000-4000-8000-000000000004', 'c9700000-0000-4000-8000-000000000001', 'Item 4', 1000, 'piece', '2027-02-05', null),
  ('e9700000-0000-4000-8000-000000000005', 'c9700000-0000-4000-8000-000000000001', 'Item 5', 1000, 'piece', '2027-02-06', null),
  ('e9700000-0000-4000-8000-000000000006', 'c9700000-0000-4000-8000-000000000001', 'Item 6', 1000, 'piece', '2027-02-06', null),
  ('e9700000-0000-4000-8000-000000000007', 'c9700000-0000-4000-8000-000000000001', 'Item 7', 1000, 'piece', '2027-02-06', null),
  ('e9700000-0000-4000-8000-000000000008', 'c9700000-0000-4000-8000-000000000001', 'Empty', 0, 'piece', '2027-02-06', null),
  ('e9700000-0000-4000-8000-000000000009', 'c9700000-0000-4000-8000-000000000001', 'Deleted', 1000, 'piece', '2027-02-06', '2027-02-01');

select is(
  private.generate_gamification_household_weekly_set(
    'c9700000-0000-4000-8000-000000000001', '2027-02-04 12:00:00+00'
  ),
  3,
  'at-risk inventory produces one rescue slot and two pool picks'
);
select is(
  (select count(*)::integer
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000001'),
  3,
  'the weekly set contains exactly three instances'
);
select is(
  (select count(*)::integer
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000001'
     and state = 'active'),
  3,
  'weekly challenges start active without a manual activation step'
);
select is(
  (select target
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000001'
     and definition_id = 'household-week-rescue'),
  5,
  'the rescue target counts live items and is capped at five'
);
select ok(
  (select bool_and(
    start_at = '2027-01-31 23:00:00+00'::timestamptz
    and end_at = '2027-02-07 23:00:00+00'::timestamptz
    and timezone_name = 'Europe/Berlin'
  )
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000001'),
  'week bounds use the household timezone across the local calendar week'
);
select ok(
  (select bool_and(
    case
      when definition_id = 'household-week-zero-waste' then target = 1
      else target = 5
    end
  )
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000001'
     and definition_id <> 'household-week-rescue'),
  'pool targets are frozen from the household activity tier'
);
select is(
  private.generate_gamification_household_weekly_set(
    'c9700000-0000-4000-8000-000000000001', '2027-02-04 12:00:00+00'
  ),
  3,
  'a second run returns the existing weekly set'
);
insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
)
values (
  'c9700000-0000-4000-8000-000000000001', 'America/Los_Angeles',
  '2027-02-04 13:00:00+00', 2
);
select is(
  private.generate_gamification_household_weekly_set(
    'c9700000-0000-4000-8000-000000000001', '2027-02-04 14:00:00+00'
  ),
  3,
  'a timezone change inside the local week keeps the same set'
);
select is(
  (select count(*)::integer
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000001'),
  3,
  'timezone changes do not create a second copy for the same calendar week'
);

select is(
  private.generate_gamification_household_weekly_set(
    'c9700000-0000-4000-8000-000000000002', '2027-01-28 12:00:00+00'
  ),
  3,
  'the first rotation week has three instances'
);
select is(
  private.generate_gamification_household_weekly_set(
    'c9700000-0000-4000-8000-000000000002', '2027-02-04 12:00:00+00'
  ),
  3,
  'the next rotation week has three instances'
);
select ok(
  (select count(*) = 3
     and count(*) filter (where definition_id = 'household-week-consumption') = 1
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000002'
     and start_at = '2027-02-01 00:00:00+00'::timestamptz),
  'no expiry stock selects consumption as the fallback slot'
);
select is(
  (select count(*)::integer
   from public.gamification_household_challenge_instances as current_week
   join public.gamification_household_challenge_instances as prior_week
     on prior_week.household_id = current_week.household_id
     and prior_week.definition_id = current_week.definition_id
     and prior_week.start_at = '2027-01-25 00:00:00+00'::timestamptz
     and prior_week.rule_payload ->> 'weeklySlot' in ('pool', 'zero_waste')
   where current_week.household_id = 'c9700000-0000-4000-8000-000000000002'
     and current_week.start_at = '2027-02-01 00:00:00+00'::timestamptz
     and current_week.rule_payload ->> 'weeklySlot' in ('pool', 'zero_waste')),
  0,
  'pool picks do not repeat topics from the prior week'
);
select is(
  private.generate_gamification_household_weekly_set(
    'c9700000-0000-4000-8000-000000000002', '2027-02-04 12:00:00+00'
  ),
  3,
  'repeated generation leaves the same three instances'
);
select is(
  private.generate_gamification_household_weekly_set(
    'c9700000-0000-4000-8000-000000000003', '2027-02-04 12:00:00+00'
  ),
  0,
  'disabled household participation does not create a set'
);

insert into public.gamification_source_outcomes (
  id, scope_type, scope_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, occurred_at, domain_day, timezone_revision, state,
  source_revision, last_operation_id
)
values
  ('d9700000-0000-4000-8000-000000000001', 'household', 'c9700000-0000-4000-8000-000000000001', 'a9700000-0000-4000-8000-000000000001', 'inventory_consumed', 1, 'f9700000-0000-4000-8000-000000000001', '2027-02-03 12:00:00+00', '2027-02-03', 1, 'active', 1, 'b9700000-0000-4000-8000-000000000001'),
  ('d9700000-0000-4000-8000-000000000002', 'household', 'c9700000-0000-4000-8000-000000000001', 'a9700000-0000-4000-8000-000000000001', 'inventory_consumed', 1, 'f9700000-0000-4000-8000-000000000002', '2027-02-03 12:00:00+00', '2027-02-03', 1, 'active', 1, 'b9700000-0000-4000-8000-000000000002'),
  ('d9700000-0000-4000-8000-000000000003', 'household', 'c9700000-0000-4000-8000-000000000004', 'a9700000-0000-4000-8000-000000000001', 'inventory_consumed', 1, 'f9700000-0000-4000-8000-000000000003', '2027-02-03 12:00:00+00', '2027-02-03', 1, 'active', 1, 'b9700000-0000-4000-8000-000000000003'),
  ('d9700000-0000-4000-8000-000000000004', 'household', 'c9700000-0000-4000-8000-000000000004', 'a9700000-0000-4000-8000-000000000001', 'inventory_consumed', 1, 'f9700000-0000-4000-8000-000000000004', '2027-02-04 12:00:00+00', '2027-02-04', 1, 'active', 1, 'b9700000-0000-4000-8000-000000000004'),
  ('d9700000-0000-4000-8000-000000000005', 'household', 'c9700000-0000-4000-8000-000000000004', 'a9700000-0000-4000-8000-000000000001', 'inventory_wasted', 1, 'f9700000-0000-4000-8000-000000000005', '2027-02-04 13:00:00+00', '2027-02-04', 1, 'active', 1, 'b9700000-0000-4000-8000-000000000005');

insert into public.gamification_household_outcome_events (
  household_id, event_id, source_type, occurred_at, domain_day, state
)
values
  ('c9700000-0000-4000-8000-000000000001', 'd9700000-0000-4000-8000-000000000001', 'inventory_consumed', '2027-02-03 12:00:00+00', '2027-02-03', 'active'),
  ('c9700000-0000-4000-8000-000000000001', 'd9700000-0000-4000-8000-000000000002', 'inventory_consumed', '2027-02-03 12:00:00+00', '2027-02-03', 'active'),
  ('c9700000-0000-4000-8000-000000000004', 'd9700000-0000-4000-8000-000000000003', 'inventory_consumed', '2027-02-03 12:00:00+00', '2027-02-03', 'active'),
  ('c9700000-0000-4000-8000-000000000004', 'd9700000-0000-4000-8000-000000000004', 'inventory_consumed', '2027-02-04 12:00:00+00', '2027-02-04', 'active'),
  ('c9700000-0000-4000-8000-000000000004', 'd9700000-0000-4000-8000-000000000005', 'inventory_wasted', '2027-02-04 13:00:00+00', '2027-02-04', 'active');

insert into private.inventory_consumed_outcome_payloads (
  household_id, source_completion_id, occurred_at, payload, state
)
values
  ('c9700000-0000-4000-8000-000000000001', 'f9700000-0000-4000-8000-000000000001', '2027-02-03 12:00:00+00', '{"expiry_date":"2027-02-05"}', 'active'),
  ('c9700000-0000-4000-8000-000000000001', 'f9700000-0000-4000-8000-000000000002', '2027-02-03 12:00:00+00', '{"expiry_date":"2027-02-10"}', 'active'),
  ('c9700000-0000-4000-8000-000000000004', 'f9700000-0000-4000-8000-000000000003', '2027-02-03 12:00:00+00', '{"expiry_date":"2027-02-05"}', 'active'),
  ('c9700000-0000-4000-8000-000000000004', 'f9700000-0000-4000-8000-000000000004', '2027-02-04 12:00:00+00', '{"expiry_date":"2027-02-06"}', 'active');

update public.gamification_household_challenge_instances
set state = 'active'
where household_id = 'c9700000-0000-4000-8000-000000000001'
  and definition_id = 'household-week-rescue';

insert into public.gamification_household_challenge_instances (
  household_id, definition_id, definition_version, allowed_source_types,
  target, unit, start_at, end_at, timezone_name, rule_payload, state, progress
)
values (
  'c9700000-0000-4000-8000-000000000004', 'household-week-zero-waste', 1,
  array['inventory_consumed', 'inventory_wasted'], 1, 'active_outcomes',
  '2027-02-01 00:00:00+00', '2027-02-08 00:00:00+00', 'UTC',
  '{"weeklySlot":"zero_waste"}', 'active', 0
);

select private.fold_gamification_household_challenges('c9700000-0000-4000-8000-000000000001');
select private.fold_gamification_household_challenges('c9700000-0000-4000-8000-000000000004');

select is(
  (select progress
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000001'
     and definition_id = 'household-week-rescue'),
  1,
  'the rescue fold ignores consumption outside the expiry window'
);
select is(
  (select count(*)::integer
   from public.gamification_household_challenge_inputs as input
   join public.gamification_household_challenge_instances as instance
     on instance.id = input.instance_id
   where instance.household_id = 'c9700000-0000-4000-8000-000000000001'
     and instance.definition_id = 'household-week-rescue'
     and input.state = 'active'),
  1,
  'only qualified rescue outcomes enter the rescue projection'
);
select is(
  (select progress
   from public.gamification_household_challenge_instances
   where household_id = 'c9700000-0000-4000-8000-000000000004'
     and definition_id = 'household-week-zero-waste'),
  1,
  'zero-waste progress is rescued items minus wasted items'
);

select * from finish();
rollback;

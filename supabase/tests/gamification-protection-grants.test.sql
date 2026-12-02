-- Verdienbare Schutz-Tage: Quelle, Idempotenz, Cap und Owner-RLS.
begin;
\ir helpers.sql
select plan(11);

select tests.create_user('ad800000-0000-4000-8000-000000000001', 'protection-owner@fam.test');
select tests.create_user('ad800000-0000-4000-8000-000000000002', 'protection-other@fam.test');
select tests.authenticate_as('ad800000-0000-4000-8000-000000000001');
select public.create_household('Protection Grant Household') as protection_household \gset
select tests.as_postgres();
insert into public.gamification_household_participation (
  owner_account_id, household_id, state, participation_revision
) values (
  'ad800000-0000-4000-8000-000000000001', :'protection_household', 'enabled', 1
);
insert into public.gamification_household_challenge_instances (
  household_id, definition_id, definition_version, allowed_source_types,
  target, unit, start_at, end_at, timezone_name, rule_payload, state, progress
)
select :'protection_household', definition.definition_id, definition.definition_version,
       definition.allowed_source_types, definition.target, definition.unit,
       week_date.week_start::timestamptz, (week_date.week_start + 7)::timestamptz, 'UTC',
       jsonb_build_object('weeklyWeekStart', week_date.week_start::text), 'completed', definition.target
from generate_series(0, 3) as week(week_offset)
cross join lateral (
  select (current_date - (extract(isodow from current_date)::integer - 1) - 21
          + week.week_offset * 7)::date as week_start
) as week_date
cross join (
  select definition_id, definition_version, allowed_source_types, target, unit
  from public.gamification_household_challenge_definitions
  where definition_id in (
    'household-week-rescue', 'household-week-cooking', 'household-week-plan'
  )
) as definition;

select ok(
  private.grant_gamification_protection_day(
    'ad800000-0000-4000-8000-000000000001', 'streak_milestone', '30'
  ),
  '30-Tage-Meilenstein kann einen Schutz-Tag geben'
);
select ok(
  private.grant_gamification_protection_day(
    'ad800000-0000-4000-8000-000000000001', 'streak_milestone', '60'
  ),
  '60-Tage-Meilenstein kann einen Schutz-Tag geben'
);
select ok(
  private.grant_gamification_protection_day(
    'ad800000-0000-4000-8000-000000000001', 'streak_milestone', '100'
  ),
  '100-Tage-Meilenstein kann einen Schutz-Tag geben'
);
select private.grant_gamification_protection_for_perfect_weeks(
  :'protection_household', current_date - (extract(isodow from current_date)::integer - 1)
);
select ok(
  exists (
    select 1 from public.gamification_protection_grants
    where owner_account_id = 'ad800000-0000-4000-8000-000000000001'
      and source_type = 'perfect_household_weeks'
  ),
  'vier perfekte Haushaltswochen geben einen Schutz-Tag'
);
select ok(
  private.grant_gamification_protection_day(
    'ad800000-0000-4000-8000-000000000001', 'perfect_household_weeks',
    :'protection_household' || ':second', :'protection_household', current_date + 7
  ),
  'ein fuenfter verdienter Schutz-Tag bleibt moeglich'
);

select is(
  private.grant_gamification_protection_day(
    'ad800000-0000-4000-8000-000000000001', 'streak_milestone', 'cap-overflow'
  ),
  false,
  'das Guthaben bleibt auf fuenf Schutz-Tage begrenzt'
);
select is(
  private.grant_gamification_protection_day(
    'ad800000-0000-4000-8000-000000000001', 'streak_milestone', '30'
  ),
  false,
  'derselbe Meilenstein gibt keinen zweiten Schutz-Tag'
);

insert into public.gamification_protection_days (
  owner_account_id, domain_day, state
) values (
  'ad800000-0000-4000-8000-000000000001', current_date - 1, 'protected'
);
select ok(
  private.grant_gamification_protection_day(
    'ad800000-0000-4000-8000-000000000001', 'streak_milestone', '30-after-use'
  ),
  'ein verbrauchter Schutz-Tag macht wieder Platz fuer einen Grant'
);
select is(
  (select count(*)::integer
   from public.gamification_protection_grants
   where owner_account_id = 'ad800000-0000-4000-8000-000000000001' and state = 'active')
   - (select count(*)::integer
      from public.gamification_protection_days
      where owner_account_id = 'ad800000-0000-4000-8000-000000000001' and state = 'protected'),
  5,
  'verfuegbare Grants ziehen verbrauchte Schutz-Tage ab'
);

select tests.authenticate_as('ad800000-0000-4000-8000-000000000002');
select is(
  (select count(*)::integer from public.gamification_protection_grants),
  0,
  'andere Accounts koennen Grants nicht lesen'
);
select tests.as_postgres();
select is(
  (select count(*)::integer
   from public.gamification_protection_grants
   where owner_account_id = 'ad800000-0000-4000-8000-000000000001'),
  6,
  'der Besitzer kann seine Grant-Zeilen lesen'
);

select * from finish();
rollback;

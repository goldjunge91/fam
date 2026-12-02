-- fam-gqde Task 18.3: Property 20 — Ausgeschlossene Quellen bleiben wirkungslos.
-- 100 ausgeschlossene Ereignisse (Gewicht, Workouts, Fasten, Child Profiles,
-- App-Oeffnungen, Navigation, Screen Views, Taps, UI-Zustaende, Recipe Edits,
-- Food Entry Rows, generisches out/undo/reopen, Plan-Inhalte) an der Boundary.
-- Erwartung: kein Source Outcome, kein XP, kein Achievement, kein Challenge-
-- Progress, kein Streak, kein Household Progress. Cooking und Private Meal
-- Log mit unterschiedlichen IDs duerfen zwei Outcomes erzeugen.
begin;
\ir helpers.sql
select plan(8);

select tests.create_user('a2600000-0000-4000-8000-000000000001', 'p20-account@fam.test');
select tests.authenticate_as('a2600000-0000-4000-8000-000000000001');
select public.create_household('P20 Household') as household_id \gset
select public.set_gamification_timezone(
  'account', 'a2600000-0000-4000-8000-000000000001'::uuid, 'UTC'
);
select public.set_gamification_timezone('household', :'household_id'::uuid, 'UTC');
select public.apply_gamification_command(
  'a2600000-0000-4000-8000-000000000011'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
);
select public.apply_gamification_command(
  'a2600000-0000-4000-8000-000000000012'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
);
select tests.as_postgres();

create temp table p20_results (
  iteration integer primary key,
  attempted text not null,
  sqlstate text not null
) on commit drop;

create temp table p20_fixture (key text primary key, val text) on commit drop;
insert into p20_fixture values ('household_id', :'household_id');

do $$
declare
  i integer;
  v_household uuid := (select val from p20_fixture where key = 'household_id')::uuid;
  v_excluded text[] := array[
    'weight_logged', 'workout_completed', 'fasting_completed', 'child_profile_updated',
    'app_opened', 'navigation_performed', 'screen_viewed', 'tap_registered',
    'ui_state_changed', 'recipe_edited', 'food_entry_saved', 'out',
    'generic_undo', 'generic_restore', 'generic_reopen', 'meal_plan_content_changed'
  ];
  v_attempted text;
  v_kind text;
  v_scope text;
  v_operation uuid;
  v_sqlstate text;
  v_errmessage text;
begin
  for i in 1..100 loop
    v_operation := ('c2600000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    v_attempted := v_excluded[(i % 16) + 1];
    -- Drei Angriffsformen rotierend: ausgeschlossener Source Type, unbekannter
    -- Command-Kind, ausgeschlossener Typ im falschen Scope.
    if i % 3 = 0 then
      v_kind := 'source_outcome.delete';
      v_attempted := 'source_outcome.delete';
    elsif i % 3 = 1 then
      v_kind := 'source_outcome.complete';
    else
      v_kind := 'source_outcome.complete';
    end if;
    v_scope := case when i % 2 = 0 then 'household' else 'account' end;

    perform tests.authenticate_as('a2600000-0000-4000-8000-000000000001');
    begin
      perform public.apply_gamification_command(
        v_operation,
        jsonb_build_object(
          'kind', v_kind,
          'scopeType', v_scope,
          'scopeId', case
            when v_scope = 'household' then v_household::text
            else 'a2600000-0000-4000-8000-000000000001'
          end,
          'sourceType', v_attempted,
          'sourceCompletionId', v_operation::text,
          'occurredAt', '2026-11-27T12:00:00Z',
          'domainDay', '2026-11-27',
          'timezoneRevision', 1,
          'payload', '{}'::jsonb
        )
      );
      v_sqlstate := 'no-error';
    exception when others then
      get stacked diagnostics v_sqlstate = returned_sqlstate, v_errmessage = message_text;
    end;
    perform tests.as_postgres();
    insert into p20_results values (i, v_attempted, v_sqlstate);
  end loop;
end;
$$;

select is(
  (select count(*) from p20_results),
  100::bigint,
  '100 ausgeschlossene Ereignisse wurden an die Boundary geliefert'
);
select is(
  (select count(*) from p20_results where sqlstate is distinct from '22023'),
  0::bigint,
  'Jedes ausgeschlossene Ereignis wird als invalid_payload abgelehnt'
);
select is(
  (select count(*) from public.gamification_source_outcomes as outcome
   where (outcome.scope_type = 'account'
          and outcome.scope_id = 'a2600000-0000-4000-8000-000000000001'::uuid)
      or (outcome.scope_type = 'household' and outcome.scope_id = :'household_id'::uuid)),
  0::bigint,
  'Kein Source Outcome aus ausgeschlossenen Ereignissen'
);
select is(
  (select count(*) from public.gamification_xp_grants as grant_row
   where grant_row.owner_account_id = 'a2600000-0000-4000-8000-000000000001'::uuid)
  + (select count(*) from public.gamification_achievement_states as state
     where state.owner_account_id = 'a2600000-0000-4000-8000-000000000001'::uuid)
  + (select count(*) from public.gamification_personal_active_days as day
     where day.owner_account_id = 'a2600000-0000-4000-8000-000000000001'::uuid)
  + (select count(*) from public.gamification_private_challenge_inputs as input
     where input.owner_account_id = 'a2600000-0000-4000-8000-000000000001'::uuid),
  0::bigint,
  'Kein XP, Achievement, aktiver Tag oder Challenge-Beitrag'
);
select is(
  (select count(*) from public.gamification_household_outcome_events as event
   where event.household_id = :'household_id'::uuid)
  + (select count(*) from public.gamification_household_progress_weeks as weeks
     where weeks.household_id = :'household_id'::uuid)
  + (select count(*) from public.gamification_personal_streaks as streak
     where streak.owner_account_id = 'a2600000-0000-4000-8000-000000000001'::uuid
       and streak.current_streak > 0),
  0::bigint,
  'Kein Household Progress und kein Streak aus ausgeschlossenen Ereignissen'
);

-- Erlaubtes Gegenbeispiel: Cooking und Private Meal Log mit unterschiedlichen
-- Source Types und Completion IDs erzeugen genau zwei Outcomes.
select date_trunc('milliseconds', clock_timestamp() + interval '5 seconds')::text as p20_occurred \gset
insert into public.gamification_private_evidence (
  id, owner_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day, payload
) values (
  gen_random_uuid(), 'a2600000-0000-4000-8000-000000000001'::uuid,
  'private_meal_log_saved', 1,
  'c2610000-0000-4000-8000-000000000001'::uuid,
  'c2610000-0000-4000-8000-000000000011'::uuid,
  'complete', :'p20_occurred'::timestamptz, current_date, '{}'::jsonb
);
insert into public.gamification_household_evidence (
  id, household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  gen_random_uuid(), :'household_id'::uuid,
  'a2600000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 1,
  'c2610000-0000-4000-8000-000000000002'::uuid,
  'c2610000-0000-4000-8000-000000000012'::uuid,
  'complete', :'p20_occurred'::timestamptz, current_date, 1, '{}'::jsonb
);
select tests.authenticate_as('a2600000-0000-4000-8000-000000000001');
select public.apply_gamification_command(
  'c2610000-0000-4000-8000-000000000011'::uuid,
  jsonb_build_object(
    'kind', 'source_outcome.complete', 'scopeType', 'account',
    'scopeId', 'a2600000-0000-4000-8000-000000000001',
    'sourceType', 'private_meal_log_saved',
    'sourceCompletionId', 'c2610000-0000-4000-8000-000000000001',
    'occurredAt', :'p20_occurred',
    'domainDay', current_date::text, 'timezoneRevision', 1, 'payload', '{}'::jsonb
  )
);
select public.apply_gamification_command(
  'c2610000-0000-4000-8000-000000000012'::uuid,
  jsonb_build_object(
    'kind', 'source_outcome.complete', 'scopeType', 'household',
    'scopeId', :'household_id',
    'sourceType', 'cooking_session_completed',
    'sourceCompletionId', 'c2610000-0000-4000-8000-000000000002',
    'occurredAt', :'p20_occurred',
    'domainDay', current_date::text, 'timezoneRevision', 1, 'payload', '{}'::jsonb
  )
);
select tests.as_postgres();

select is(
  (select count(*) from public.gamification_source_outcomes as outcome
   where (outcome.scope_type = 'account'
          and outcome.scope_id = 'a2600000-0000-4000-8000-000000000001'::uuid)
      or (outcome.scope_type = 'household' and outcome.scope_id = :'household_id'::uuid)),
  2::bigint,
  'Cooking und Private Meal Log mit eigenen IDs erzeugen genau zwei Outcomes'
);
select is(
  (select coalesce(sum(grant_row.awarded_xp), 0) from public.gamification_xp_grants as grant_row
   where grant_row.owner_account_id = 'a2600000-0000-4000-8000-000000000001'::uuid
     and grant_row.state = 'active'),
  20::bigint,
  'Beide erlaubten Quellen erzeugen je 10 XP'
);
select is(
  (select count(*) from public.gamification_household_outcome_events as event
   where event.household_id = :'household_id'::uuid),
  1::bigint,
  'Nur das Household Outcome erscheint im Event-Spiegel (Meal Log bleibt privat)'
);

select * from finish();
rollback;

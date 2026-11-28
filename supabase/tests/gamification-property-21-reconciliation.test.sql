-- fam-gqde Task 12.4: Property 21 — Reconciliation ist wiederholbar und fehlertolerant.
-- 100 Wiederholungen des reinen Reconcilers (alle Projektions-Folds) ueber
-- demselben autoritativen Stand. Erwartung: keine zusaetzlichen Grants,
-- Unlocks, aktiven Tage oder Challenge-Beitraege; Rejected Operations,
-- Reversal-vor-Completion, stale Reversal und Frozen Challenges konvergieren
-- ohne zusaetzliche Wirkung; Source Domain-Evidence bleibt erhalten.
\ir helpers.sql
begin;
select plan(9);

select tests.create_user('a2700000-0000-4000-8000-000000000001', 'p21-account@fam.test');
select tests.authenticate_as('a2700000-0000-4000-8000-000000000001');
select public.create_household('P21 Household') as household_id \gset
select public.set_gamification_timezone(
  'account', 'a2700000-0000-4000-8000-000000000001'::uuid, 'UTC'
);
select public.set_gamification_timezone('household', :'household_id'::uuid, 'UTC');
select public.apply_gamification_command(
  'a2700000-0000-4000-8000-000000000011'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
);
select public.apply_gamification_command(
  'a2700000-0000-4000-8000-000000000012'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
);
select tests.as_postgres();

-- Private Challenge Instance (aktiv) und eingefrorene Instance.
insert into public.gamification_private_challenge_definitions (
  definition_id, definition_version, allowed_source_types, target, unit
) values (
  'p21-def', 1, array['private_meal_log_saved'], 1, 'active_meal_logs'
);
insert into public.gamification_private_challenge_instances (
  owner_account_id, definition_id, definition_version, allowed_source_types,
  target, unit, start_at, end_at, timezone_name, state, progress
) values (
  'a2700000-0000-4000-8000-000000000001'::uuid, 'p21-def', 1,
  array['private_meal_log_saved'], 1, 'active_meal_logs',
  current_date - 10, current_date + 10, 'UTC', 'active', 0
);
insert into public.gamification_private_challenge_instances (
  owner_account_id, definition_id, definition_version, allowed_source_types,
  target, unit, start_at, end_at, timezone_name, state, progress, frozen_at
) values (
  'a2700000-0000-4000-8000-000000000001'::uuid, 'p21-def', 1,
  array['private_meal_log_saved'], 1, 'active_meal_logs',
  current_date - 30, current_date - 20, 'UTC', 'completed', 1,
  (current_date - 20)::timestamptz
);

-- Autoritativer Stand: aktives Meal Outcome, Cooking complete+reverse+restore.
insert into public.gamification_private_evidence (
  id, owner_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day, payload
) values (
  'a2700000-0000-4000-8000-0000000000e1'::uuid,
  'a2700000-0000-4000-8000-000000000001'::uuid,
  'private_meal_log_saved', 1,
  'c2700000-0000-4000-8000-000000000001'::uuid,
  'c2700000-0000-4000-8000-000000000011'::uuid,
  'complete',
  date_trunc('milliseconds', clock_timestamp() + interval '3 seconds'),
  current_date, '{}'::jsonb
);
select (occurred_at)::text as meal_occurred
from public.gamification_private_evidence
where id = 'a2700000-0000-4000-8000-0000000000e1'::uuid \gset
select tests.authenticate_as('a2700000-0000-4000-8000-000000000001');
select public.apply_gamification_command(
  'c2700000-0000-4000-8000-000000000011'::uuid,
  jsonb_build_object(
    'kind', 'source_outcome.complete', 'scopeType', 'account',
    'scopeId', 'a2700000-0000-4000-8000-000000000001',
    'sourceType', 'private_meal_log_saved',
    'sourceCompletionId', 'c2700000-0000-4000-8000-000000000001',
    'occurredAt', :'meal_occurred',
    'domainDay', current_date::text, 'timezoneRevision', 1, 'payload', '{}'::jsonb
  )
);

-- Reversal vor Completion: zuerst abgelehnt, nach der Completion akzeptiert.
select tests.as_postgres();
insert into public.gamification_household_evidence (
  id, household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  gen_random_uuid(), :'household_id'::uuid,
  'a2700000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 1,
  'c2700000-0000-4000-8000-000000000002'::uuid,
  'c2700000-0000-4000-8000-000000000022'::uuid,
  'reverse',
  date_trunc('milliseconds', clock_timestamp() + interval '4 seconds'),
  current_date, 1, '{}'::jsonb
);
insert into public.gamification_household_evidence (
  id, household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  gen_random_uuid(), :'household_id'::uuid,
  'a2700000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 1,
  'c2700000-0000-4000-8000-000000000002'::uuid,
  'c2700000-0000-4000-8000-000000000021'::uuid,
  'complete',
  date_trunc('milliseconds', clock_timestamp() + interval '3 seconds'),
  current_date, 1, '{}'::jsonb
);
insert into public.gamification_household_evidence (
  id, household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  gen_random_uuid(), :'household_id'::uuid,
  'a2700000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 1,
  'c2700000-0000-4000-8000-000000000002'::uuid,
  'c2700000-0000-4000-8000-000000000023'::uuid,
  'restore',
  date_trunc('milliseconds', clock_timestamp() + interval '5 seconds'),
  current_date, 1, '{}'::jsonb
);
select tests.as_postgres();
select (occurred_at)::text as cook_complete_at
from public.gamification_household_evidence
where operation_id = 'c2700000-0000-4000-8000-000000000021'::uuid \gset
select (occurred_at)::text as cook_reverse_at
from public.gamification_household_evidence
where operation_id = 'c2700000-0000-4000-8000-000000000022'::uuid \gset
select (occurred_at)::text as cook_restore_at
from public.gamification_household_evidence
where operation_id = 'c2700000-0000-4000-8000-000000000023'::uuid \gset

-- 1) Reversal ohne Completion wird abgelehnt; Evidence bleibt erhalten.
select tests.authenticate_as('a2700000-0000-4000-8000-000000000001');
select throws_ok(
  format(
    $fmt$ select public.apply_gamification_command(
      'c2700000-0000-4000-8000-000000000022'::uuid,
      '{"kind":"source_outcome.reverse","scopeType":"household","scopeId":"%s","sourceType":"cooking_session_completed","sourceCompletionId":"c2700000-0000-4000-8000-000000000002","occurredAt":"%s","domainDay":"%s","timezoneRevision":1,"payload":{}}'::jsonb
    ) $fmt$,
    :'household_id',
    :'cook_reverse_at',
    current_date::text
  ),
  '22023',
  'gamification_invalid_source_transition',
  'Reversal vor Completion wird ohne Zustandsaenderung abgelehnt'
);
select tests.as_postgres();
select is(
  (select count(*) from public.gamification_household_evidence
   where operation_id = 'c2700000-0000-4000-8000-000000000022'::uuid),
  1::bigint,
  'Source Domain-Evidence bleibt nach dem Gamification-Fehler erhalten'
);
select is(
  (select count(*) from public.gamification_command_results
   where operation_id = 'c2700000-0000-4000-8000-000000000022'::uuid),
  0::bigint,
  'Rejected Operations hinterlassen keinen Ledger-Eintrag'
);

-- 2) Completion danach akzeptiert; anschliessend konvergiert die Reversal.
select tests.authenticate_as('a2700000-0000-4000-8000-000000000001');
select public.apply_gamification_command(
  'c2700000-0000-4000-8000-000000000021'::uuid,
  jsonb_build_object(
    'kind', 'source_outcome.complete', 'scopeType', 'household',
    'scopeId', :'household_id',
    'sourceType', 'cooking_session_completed',
    'sourceCompletionId', 'c2700000-0000-4000-8000-000000000002',
    'occurredAt', :'cook_complete_at',
    'domainDay', current_date::text, 'timezoneRevision', 1, 'payload', '{}'::jsonb
  )
);
select public.apply_gamification_command(
  'c2700000-0000-4000-8000-000000000022'::uuid,
  jsonb_build_object(
    'kind', 'source_outcome.reverse', 'scopeType', 'household',
    'scopeId', :'household_id',
    'sourceType', 'cooking_session_completed',
    'sourceCompletionId', 'c2700000-0000-4000-8000-000000000002',
    'occurredAt', :'cook_reverse_at',
    'domainDay', current_date::text, 'timezoneRevision', 1, 'payload', '{}'::jsonb
  )
);
select public.apply_gamification_command(
  'c2700000-0000-4000-8000-000000000023'::uuid,
  jsonb_build_object(
    'kind', 'source_outcome.restore', 'scopeType', 'household',
    'scopeId', :'household_id',
    'sourceType', 'cooking_session_completed',
    'sourceCompletionId', 'c2700000-0000-4000-8000-000000000002',
    'occurredAt', :'cook_restore_at',
    'domainDay', current_date::text, 'timezoneRevision', 1, 'payload', '{}'::jsonb
  )
);
select tests.as_postgres();
select is(
  (select outcome.state || ':' || outcome.source_revision
   from public.gamification_source_outcomes as outcome
   where outcome.scope_type = 'household'
     and outcome.scope_id = :'household_id'::uuid
     and outcome.source_completion_id = 'c2700000-0000-4000-8000-000000000002'::uuid),
  'active:3',
  'Reversal-vor-Completion konvergiert, sobald beide Records vorliegen'
);

-- 3) Stale Reversal-Kopie (dieselbe Operation erneut geliefert): der Ledger
-- beantwortet sie ohne erneute Wirkung; der Stand bleibt active Revision 3.
select tests.authenticate_as('a2700000-0000-4000-8000-000000000001');
select (public.apply_gamification_command(
  'c2700000-0000-4000-8000-000000000022'::uuid,
  jsonb_build_object(
    'kind', 'source_outcome.reverse', 'scopeType', 'household',
    'scopeId', :'household_id',
    'sourceType', 'cooking_session_completed',
    'sourceCompletionId', 'c2700000-0000-4000-8000-000000000002',
    'occurredAt', :'cook_reverse_at',
    'domainDay', current_date::text, 'timezoneRevision', 1, 'payload', '{}'::jsonb
  )
) -> 'response' ->> 'sourceRevision') as stale_reverse_revision \gset
select tests.as_postgres();
select is(
  :'stale_reverse_revision'::text,
  '2',
  'Stale Reversal-Kopie erhaelt die gespeicherte Revision (kein neuer Fold)'
);
select is(
  (select outcome.state || ':' || outcome.source_revision
   from public.gamification_source_outcomes as outcome
   where outcome.scope_type = 'household'
     and outcome.scope_id = :'household_id'::uuid
     and outcome.source_completion_id = 'c2700000-0000-4000-8000-000000000002'::uuid),
  'active:3',
  'Restoration bleibt aktiv: groessere Source Revision gewinnt'
);

-- Momentaufnahme aller Projektionstabellen fuer die 100 Reconciler-Laeufe.
create temp table p21_snap_grants as select * from public.gamification_xp_grants;
create temp table p21_snap_achievements as select * from public.gamification_achievement_states;
create temp table p21_snap_contributions as select * from public.gamification_personal_contributions;
create temp table p21_snap_days as select * from public.gamification_personal_active_days;
create temp table p21_snap_protection as select * from public.gamification_protection_days;
create temp table p21_snap_streaks as select * from public.gamification_personal_streaks;
create temp table p21_snap_instances as select * from public.gamification_private_challenge_instances;
create temp table p21_snap_inputs as select * from public.gamification_private_challenge_inputs;
create temp table p21_snap_events as select * from public.gamification_household_outcome_events;
create temp table p21_snap_weeks as select * from public.gamification_household_progress_weeks;
create temp table p21_snap_outcomes as select * from public.gamification_source_outcomes;

create temp table p21_fixture (key text primary key, val text) on commit drop;
insert into p21_fixture values ('household_id', :'household_id');
insert into p21_fixture
select 'cook_evidence', id::text
from public.gamification_household_evidence
where operation_id = 'c2700000-0000-4000-8000-000000000023'::uuid;

do $$
declare
  i integer;
  v_household uuid := (select val from p21_fixture where key = 'household_id')::uuid;
begin
  for i in 1..100 loop
    perform private.fold_gamification_personal_projection(
      'account',
      'a2700000-0000-4000-8000-000000000001'::uuid,
      'private_meal_log_saved',
      'c2700000-0000-4000-8000-000000000001'::uuid,
      'a2700000-0000-4000-8000-0000000000e1'::uuid,
      'active'
    );
    perform private.fold_gamification_personal_projection(
      'household',
      v_household,
      'cooking_session_completed',
      'c2700000-0000-4000-8000-000000000002'::uuid,
      (select val from p21_fixture where key = 'cook_evidence')::uuid,
      'active'
    );
    perform private.fold_gamification_household_challenges(v_household);
    perform private.fold_gamification_household_progress(v_household);
  end loop;
end;
$$;

select is(
  (select count(*) from (
     (select * from public.gamification_xp_grants except select * from p21_snap_grants)
     union all
     (select * from p21_snap_grants except select * from public.gamification_xp_grants)
   ) as diff)
  + (select count(*) from (
     (select * from public.gamification_achievement_states except select * from p21_snap_achievements)
     union all
     (select * from p21_snap_achievements except select * from public.gamification_achievement_states)
   ) as diff)
  + (select count(*) from (
     (select * from public.gamification_personal_contributions except select * from p21_snap_contributions)
     union all
     (select * from p21_snap_contributions except select * from public.gamification_personal_contributions)
   ) as diff),
  0::bigint,
  '100 Reconciler-Laeufe: keine zusaetzlichen Grants, Unlocks oder Contributions'
);
select is(
  (select count(*) from (
     (select * from public.gamification_personal_active_days except select * from p21_snap_days)
     union all
     (select * from p21_snap_days except select * from public.gamification_personal_active_days)
   ) as diff)
  + (select count(*) from (
     (select * from public.gamification_protection_days except select * from p21_snap_protection)
     union all
     (select * from p21_snap_protection except select * from public.gamification_protection_days)
   ) as diff)
  + (select count(*) from (
     (select * from public.gamification_personal_streaks except select * from p21_snap_streaks)
     union all
     (select * from p21_snap_streaks except select * from public.gamification_personal_streaks)
   ) as diff),
  0::bigint,
  '100 Reconciler-Laeufe: keine zusaetzlichen aktiven Tage oder Streak-Aenderungen'
);
select is(
  (select count(*) from (
     (select * from public.gamification_private_challenge_instances except select * from p21_snap_instances)
     union all
     (select * from p21_snap_instances except select * from public.gamification_private_challenge_instances)
   ) as diff)
  + (select count(*) from (
     (select * from public.gamification_private_challenge_inputs except select * from p21_snap_inputs)
     union all
     (select * from p21_snap_inputs except select * from public.gamification_private_challenge_inputs)
   ) as diff)
  + (select count(*) from (
     (select * from public.gamification_household_outcome_events except select * from p21_snap_events)
     union all
     (select * from p21_snap_events except select * from public.gamification_household_outcome_events)
   ) as diff)
  + (select count(*) from (
     (select * from public.gamification_household_progress_weeks except select * from p21_snap_weeks)
     union all
     (select * from p21_snap_weeks except select * from public.gamification_household_progress_weeks)
   ) as diff)
  + (select count(*) from (
     (select * from public.gamification_source_outcomes except select * from p21_snap_outcomes)
     union all
     (select * from p21_snap_outcomes except select * from public.gamification_source_outcomes)
   ) as diff),
  0::bigint,
  'Frozen Challenges und alle uebrigen Projektionen bleiben unveraendert'
);

select * from finish();
rollback;

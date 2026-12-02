-- fam-gqde Task 15.4: Property 10 — Household Challenge bleibt aggregiert und eingefroren.
-- 100 Household Challenge Instances mit erlaubten und unerlaubten Quellen in
-- vier Fallklassen: Fensterzaehlung, Reversal/Restoration, Freeze bei Ende,
-- Multi-Member-Aggregation. Erwartung: Progress nutzt nur erlaubte Household
-- Outcomes aus dem opaken Event-Spiegel; private Meal Logs, XP und
-- Achievements wirken nicht; terminale Snapshots bleiben unveraendert.
begin;
\ir helpers.sql
select plan(11);

-- Emit-Hilfe: Evidence plus Boundary-Command (gemeinsam mit p9-Muster).
create or replace function tests.p10_emit(
  p_actor uuid,
  p_household uuid,
  p_source_type text,
  p_completion uuid,
  p_operation uuid,
  p_action text,
  p_occurred timestamptz
) returns jsonb
language plpgsql
as $$
declare
  v_scope text := case when p_source_type = 'private_meal_log_saved' then 'account' else 'household' end;
  v_scope_id uuid := case when p_source_type = 'private_meal_log_saved' then p_actor else p_household end;
  v_command jsonb;
  v_response jsonb;
begin
  perform tests.as_postgres();
  if v_scope = 'household' then
    insert into public.gamification_household_evidence (
      id, household_id, actor_account_id, source_type, source_definition_version,
      source_completion_id, operation_id, action, occurred_at, domain_day,
      timezone_revision, payload
    ) values (
      gen_random_uuid(), p_household, p_actor, p_source_type, 1,
      p_completion, p_operation, p_action, p_occurred,
      (p_occurred at time zone 'UTC')::date, 1,
      jsonb_build_object('op', p_operation::text)
    );
  else
    insert into public.gamification_private_evidence (
      id, owner_account_id, source_type, source_definition_version,
      source_completion_id, operation_id, action, occurred_at, domain_day, payload
    ) values (
      gen_random_uuid(), p_actor, p_source_type, 1,
      p_completion, p_operation, p_action, p_occurred,
      (p_occurred at time zone 'UTC')::date,
      jsonb_build_object('op', p_operation::text)
    );
  end if;
  v_command := jsonb_build_object(
    'kind', 'source_outcome.' || p_action,
    'scopeType', v_scope,
    'scopeId', v_scope_id::text,
    'sourceType', p_source_type,
    'sourceCompletionId', p_completion::text,
    'occurredAt', p_occurred::text,
    'domainDay', ((p_occurred at time zone 'UTC')::date)::text,
    'timezoneRevision', 1,
    'payload', jsonb_build_object('op', p_operation::text)
  );
  perform tests.authenticate_as(p_actor);
  v_response := public.apply_gamification_command(p_operation, v_command);
  perform tests.as_postgres();
  return v_response;
end;
$$;

create temp table p10_results (
  iteration integer primary key,
  case_index integer not null,
  expected_progress integer,
  actual_progress integer,
  expected_state text,
  actual_state text,
  detail_ok boolean
) on commit drop;

create temp table p10_signal_results (
  challenge_id uuid not null,
  completion_signal jsonb not null,
  followup_signal jsonb not null
) on commit drop;

do $$
declare
  i integer;
  v_case integer;
  v_actor uuid;
  v_member uuid;
  v_household uuid;
  v_definition text;
  v_instance uuid;
  v_c1 uuid;
  v_c2 uuid;
  v_c3 uuid;
  v_c4 uuid;
  v_progress integer;
  v_state text;
  v_frozen timestamptz;
  v_rev_progress integer;
  v_rev_xp_count integer;
  v_restored_xp_count integer;
  v_rev_state text;
  v_detail boolean;
  v_completion_signal jsonb;
  v_followup_signal jsonb;
begin
  for i in 1..100 loop
    v_case := i % 4;
    v_actor := ('a2100000-0000-4000-8000-' || lpad(to_hex(i * 2), 12, '0'))::uuid;
    v_member := ('a2100000-0000-4000-8000-' || lpad(to_hex(i * 2 + 1), 12, '0'))::uuid;
    perform tests.create_user(v_actor, 'p10-owner-' || i || '@fam.test');
    perform tests.create_user(v_member, 'p10-member-' || i || '@fam.test');
    perform tests.authenticate_as(v_actor);
    select public.create_household('P10 Household ' || i) into v_household;
    perform tests.as_postgres();
    insert into public.household_members (household_id, user_id, role)
    values (v_household, v_member, 'member');
    insert into public.gamification_household_timezone_versions (
      household_id, timezone_name, effective_at, timezone_revision
    ) values (v_household, 'UTC', clock_timestamp() - interval '40 days', 1);
    insert into public.gamification_household_participation (
      owner_account_id, household_id, state, participation_revision, effective_at
    )
    select account.account_id, v_household, 'enabled', 1,
           clock_timestamp() - interval '40 days'
    from (values (v_actor), (v_member)) as account(account_id);
    insert into public.gamification_household_intervals (
      owner_account_id, household_id, start_revision, started_at, timezone_revision
    )
    select account.account_id, v_household, 1,
           clock_timestamp() - interval '40 days', 1
    from (values (v_actor), (v_member)) as account(account_id);
    -- Personal Participation des Owners (private Meal Logs im Privacy-Fall).
    insert into public.gamification_account_timezone_versions (
      owner_account_id, timezone_name, effective_at, timezone_revision
    ) values (v_actor, 'UTC', clock_timestamp() - interval '40 days', 1);
    insert into public.gamification_personal_participation (
      owner_account_id, state, participation_revision, effective_at
    ) values (v_actor, 'enabled', 1, clock_timestamp() - interval '40 days');
    insert into public.gamification_personal_intervals (
      owner_account_id, start_revision, started_at, timezone_revision
    ) values (v_actor, 1, clock_timestamp() - interval '40 days', 1);

    v_definition := 'p10-def-' || i;
    insert into public.gamification_household_challenge_definitions (
      definition_id, definition_version, allowed_source_types, target, unit,
      start_at, end_at
    ) values (
      v_definition, 1, array['cooking_session_completed'], 2, 'active_outcomes',
      current_date - 20, current_date + 10
    );
    insert into public.gamification_household_challenge_instances (
      household_id, definition_id, definition_version, allowed_source_types,
      target, unit, start_at, end_at, timezone_name, state, progress
    ) values (
      v_household, v_definition, 1, array['cooking_session_completed'], 2,
      'active_outcomes', current_date - 20, current_date + 10, 'UTC', 'active', 0
    )
    returning id into v_instance;

    v_c1 := ('c2100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 1), 12, '0'))::uuid;
    v_c2 := ('c2100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid;
    v_c3 := ('c2100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 3), 12, '0'))::uuid;
    v_c4 := ('c2100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 4), 12, '0'))::uuid;

    if v_case = 0 then
      -- Erlaubt 2x innen, nicht erlaubt (meal_plan) innen, erlaubt vor Start,
      -- privat (meal log) innen.
      perform tests.p10_emit(v_actor, v_household, 'cooking_session_completed',
        v_c1, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 1), 12, '0'))::uuid,
        'complete', (current_date - 15 + interval '12 hours')::timestamptz);
      v_completion_signal := tests.p10_emit(v_actor, v_household, 'cooking_session_completed',
        v_c2, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid,
        'complete', (current_date - 12 + interval '12 hours')::timestamptz);
      perform tests.p10_emit(v_actor, v_household, 'meal_plan_completed',
        v_c3, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 3), 12, '0'))::uuid,
        'complete', (current_date - 14 + interval '12 hours')::timestamptz);
      perform tests.p10_emit(v_actor, v_household, 'cooking_session_completed',
        v_c4, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 4), 12, '0'))::uuid,
        'complete', (current_date - 25 + interval '12 hours')::timestamptz);
      perform tests.p10_emit(v_actor, v_household, 'private_meal_log_saved',
        ('c2100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 5), 12, '0'))::uuid,
        ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 5), 12, '0'))::uuid,
        'complete', (current_date - 13 + interval '12 hours')::timestamptz);
      select instance.progress, instance.state into v_progress, v_state
      from public.gamification_household_challenge_instances as instance
      where instance.id = v_instance;
      insert into p10_results values (i, v_case, 2, v_progress, 'completed', v_state, true);
      if i = 4 then
        v_followup_signal := tests.p10_emit(v_actor, v_household, 'cooking_session_completed',
          ('c2100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 8), 12, '0'))::uuid,
          ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 8), 12, '0'))::uuid,
          'complete', (current_date - 11 + interval '12 hours')::timestamptz);
        insert into p10_signal_results values (
          v_instance,
          v_completion_signal -> 'response' -> 'newlyCompletedHouseholdChallengeInstanceIds',
          v_followup_signal -> 'response' -> 'newlyCompletedHouseholdChallengeInstanceIds'
        );
      end if;
    elsif v_case = 1 then
      perform tests.p10_emit(v_actor, v_household, 'cooking_session_completed',
        v_c1, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 1), 12, '0'))::uuid,
        'complete', (current_date - 15 + interval '12 hours')::timestamptz);
      perform tests.p10_emit(v_actor, v_household, 'cooking_session_completed',
        v_c2, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid,
        'complete', (current_date - 12 + interval '12 hours')::timestamptz);
      perform tests.p10_emit(v_actor, v_household, 'cooking_session_completed',
        v_c2, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 6), 12, '0'))::uuid,
        'reverse', (current_date - 11 + interval '12 hours')::timestamptz);
      select instance.progress, instance.state into v_rev_progress, v_rev_state
      from public.gamification_household_challenge_instances as instance
      where instance.id = v_instance;
      select count(*) into v_rev_xp_count
      from public.gamification_xp_grants as grant_row
      where grant_row.household_challenge_instance_id = v_instance
        and grant_row.state = 'neutralized';
      perform tests.p10_emit(v_actor, v_household, 'cooking_session_completed',
        v_c2, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 7), 12, '0'))::uuid,
        'restore', (current_date - 10 + interval '12 hours')::timestamptz);
      select instance.progress, instance.state into v_progress, v_state
      from public.gamification_household_challenge_instances as instance
      where instance.id = v_instance;
      select count(*) into v_restored_xp_count
      from public.gamification_xp_grants as grant_row
      where grant_row.household_challenge_instance_id = v_instance
        and grant_row.state = 'active';
      insert into p10_results values (
        i, v_case, 2, v_progress, 'completed', v_state,
        v_rev_progress = 1 and v_rev_state = 'active'
          and v_rev_xp_count = 2 and v_restored_xp_count = 2
      );
    elsif v_case = 2 then
      perform tests.p10_emit(v_actor, v_household, 'cooking_session_completed',
        v_c1, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 1), 12, '0'))::uuid,
        'complete', (current_date - 15 + interval '12 hours')::timestamptz);
      perform tests.p10_emit(v_actor, v_household, 'cooking_session_completed',
        v_c2, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid,
        'complete', (current_date - 12 + interval '12 hours')::timestamptz);
      update public.gamification_household_challenge_instances as instance
      set end_at = current_date - 1
      where instance.id = v_instance;
      perform tests.p10_emit(v_actor, v_household, 'cooking_session_completed',
        v_c2, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 6), 12, '0'))::uuid,
        'reverse', (current_date - 11 + interval '12 hours')::timestamptz);
      select instance.progress, instance.state, instance.frozen_at
        into v_progress, v_state, v_frozen
      from public.gamification_household_challenge_instances as instance
      where instance.id = v_instance;
      select count(*) into v_rev_progress
      from public.gamification_household_challenge_inputs as input
      where input.instance_id = v_instance and input.state = 'active';
      insert into p10_results values (
        i, v_case, 2, v_progress, 'completed', v_state,
        v_frozen is not null and v_rev_progress = 2
      );
    else
      -- Multi-Member: je ein Mitglied traegt bei, Aggregat ohne Zuordnung.
      perform tests.p10_emit(v_actor, v_household, 'cooking_session_completed',
        v_c1, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 1), 12, '0'))::uuid,
        'complete', (current_date - 15 + interval '12 hours')::timestamptz);
      perform tests.p10_emit(v_member, v_household, 'cooking_session_completed',
        v_c2, ('c6100000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid,
        'complete', (current_date - 12 + interval '12 hours')::timestamptz);
      select instance.progress, instance.state into v_progress, v_state
      from public.gamification_household_challenge_instances as instance
      where instance.id = v_instance;
      insert into p10_results values (i, v_case, 2, v_progress, 'completed', v_state, true);
    end if;
    perform private.fold_gamification_household_challenges(v_household);
  end loop;
end;
$$;

select is(
  (select count(*) from p10_results),
  100::bigint,
  '100 Household Challenge Instances wurden geliefert'
);
select is(
  (select count(*) from p10_results where actual_progress is distinct from expected_progress),
  0::bigint,
  'Progress nutzt nur erlaubte Household Outcomes'
);
select is(
  (select count(*) from p10_results where actual_state is distinct from expected_state),
  0::bigint,
  'Completion und Freeze folgen dem aggregierten Stand'
);
select is(
  (select count(*) from p10_results where not detail_ok),
  0::bigint,
  'Reversal/Restoration vor Ende; terminale Snapshots bleiben unveraendert'
);
select is(
  (select count(*)
   from p10_signal_results
   where completion_signal <> jsonb_build_array(challenge_id::text)
      or followup_signal <> '[]'::jsonb),
  0::bigint,
  'Bestaetigte Challenges melden den Abschluss einmalig'
);
select is(
  (select count(*) from public.gamification_xp_grants
   where household_challenge_instance_id is not null),
  200::bigint,
  'jeder Household-Abschluss gibt jedem teilnehmenden Account genau einen XP-Grant'
);
select is(
  (select count(*)
   from public.gamification_xp_grants
   where household_challenge_instance_id is not null
     and (awarded_xp <> 50 or state <> 'active')),
  0::bigint,
  'XP-Grants bleiben bei 50 XP aktiv'
);
select is(
  (select count(*)
   from public.gamification_household_challenge_inputs as input
   join public.gamification_household_outcome_events as event
     on event.household_id = input.household_id and event.event_id = input.event_id
   join public.gamification_household_challenge_instances as instance
     on instance.id = input.instance_id
   where input.state = 'active'
     and not (event.source_type = any(instance.allowed_source_types))),
  0::bigint,
  'Nicht erlaubte Quellen zaehlen nicht (inkl. meal_plan am falschen Typ)'
);
select is(
  (select count(*)
   from public.gamification_household_challenge_inputs as input
   join public.gamification_household_outcome_events as event
     on event.household_id = input.household_id and event.event_id = input.event_id
   join public.gamification_household_challenge_instances as instance
     on instance.id = input.instance_id
   where input.state = 'active'
     and (event.occurred_at < instance.start_at or event.occurred_at >= instance.end_at)),
  0::bigint,
  'Keine aktiven Inputs ausserhalb des halb-offenen Fensters'
);
select is(
  (select count(*)
   from public.gamification_household_challenge_inputs as input
   join public.gamification_household_outcome_events as event
     on event.household_id = input.household_id and event.event_id = input.event_id
   where event.source_type = 'private_meal_log_saved'),
  0::bigint,
  'Private Meal Logs bleiben ausgeschlossen'
);
select is(
  (select count(*)
   from information_schema.columns
   where table_schema = 'public'
     and table_name in ('gamification_household_challenge_inputs', 'gamification_household_outcome_events')
     and column_name like any (array['%actor%', '%owner%', '%member%', '%account%'])),
  0::bigint,
  'Event-Spiegel und Inputs tragen keine Mitgliedzuordnung'
);

select * from finish();
rollback;

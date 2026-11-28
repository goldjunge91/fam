-- fam-gqde Task 15.3: Property 9 — Private Challenge zaehlt nur das eigene Zeitfenster.
-- 100 private Challenge Instances (immutable Snapshots) in fuenf Fallklassen:
-- Fensterzaehlung, Reversal/Restoration, Freeze bei Ende, Leave, Reset+Opt-out.
-- Erwartung: Progress zaehlt nur eigene erlaubte aktive Quellen im
-- halb-offenen Intervall [start, end); fremde Accounts, Household Aggregate
-- und Quellen vor dem Start zaehlen nicht; Freeze/Leave/Opt-out/Reset
-- hinterlassen unveraenderte Snapshots.
\ir helpers.sql
begin;
select plan(9);

-- Fremder Account (bleibt ueber alle Iterationen gleich).
select tests.create_user('a2000000-0000-4000-8000-fff00000000b', 'p9-foreign@fam.test');
insert into public.gamification_account_timezone_versions (
  owner_account_id, timezone_name, effective_at, timezone_revision
) values (
  'a2000000-0000-4000-8000-fff00000000b'::uuid, 'UTC',
  clock_timestamp() - interval '40 days', 1
);
insert into public.gamification_personal_participation (
  owner_account_id, state, participation_revision, effective_at
) values (
  'a2000000-0000-4000-8000-fff00000000b'::uuid, 'enabled', 1,
  clock_timestamp() - interval '40 days'
);
insert into public.gamification_personal_intervals (
  owner_account_id, start_revision, started_at, timezone_revision
) values (
  'a2000000-0000-4000-8000-fff00000000b'::uuid, 1,
  clock_timestamp() - interval '40 days', 1
);

-- Emit-Hilfe: Evidence plus Boundary-Command fuer eine Source-Aktion.
create or replace function tests.p9_emit(
  p_actor uuid,
  p_household uuid,
  p_source_type text,
  p_completion uuid,
  p_operation uuid,
  p_action text,
  p_occurred timestamptz
) returns void
language plpgsql
as $$
declare
  v_scope text := case when p_source_type = 'private_meal_log_saved' then 'account' else 'household' end;
  v_scope_id uuid := case when p_source_type = 'private_meal_log_saved' then p_actor else p_household end;
  v_command jsonb;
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
  perform public.apply_gamification_command(p_operation, v_command);
  perform tests.as_postgres();
end;
$$;

create temp table p9_results (
  iteration integer primary key,
  case_index integer not null,
  expected_progress integer,
  actual_progress integer,
  expected_state text,
  actual_state text,
  detail_ok boolean
) on commit drop;

do $$
declare
  i integer;
  v_case integer;
  v_actor uuid;
  v_foreign uuid := 'a2000000-0000-4000-8000-fff00000000b';
  v_household uuid;
  v_types text[];
  v_definition text;
  v_instance uuid;
  v_target integer := 2;
  v_start timestamptz;
  v_end timestamptz;
  v_c integer;
  v_completion uuid;
  v_operation uuid;
  v_c_before uuid;
  v_c_in1 uuid;
  v_c_in2 uuid;
  v_c_contrib uuid;
  v_c_late uuid;
  v_c_foreign uuid;
  v_result jsonb;
  v_progress integer;
  v_state text;
  v_frozen timestamptz;
  v_detail boolean;
  v_new_instance uuid;
  v_rev_progress integer;
  v_rev_state text;
begin
  for i in 1..100 loop
    v_case := i % 5;
    v_actor := ('a2000000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    perform tests.create_user(v_actor, 'p9-account-' || i || '@fam.test');
    -- Fallklassen 1-4 emittieren nur Meal Logs; die Typvariation gehoert
    -- allein der Fensterzaehlung (Fall 0).
    v_types := case
      when v_case <> 0 then array['private_meal_log_saved']
      when i % 3 = 0 then array['private_meal_log_saved']
      when i % 3 = 1 then array['cooking_session_completed']
      else array['private_meal_log_saved', 'cooking_session_completed']
    end;
    v_definition := 'p9-def-' || i;
    v_start := current_date - 20;
    v_end := case when v_case = 2 then current_date + 10 else current_date + 10 end;

    -- Account-Historie (40 Tage) und Household.
    insert into public.gamification_account_timezone_versions (
      owner_account_id, timezone_name, effective_at, timezone_revision
    ) values (v_actor, 'UTC', clock_timestamp() - interval '40 days', 1);
    insert into public.gamification_personal_participation (
      owner_account_id, state, participation_revision, effective_at
    ) values (v_actor, 'enabled', 1, clock_timestamp() - interval '40 days');
    insert into public.gamification_personal_intervals (
      owner_account_id, start_revision, started_at, timezone_revision
    ) values (v_actor, 1, clock_timestamp() - interval '40 days', 1);
    perform tests.authenticate_as(v_actor);
    select public.create_household('P9 Household ' || i) into v_household;
    perform tests.as_postgres();
    insert into public.gamification_household_timezone_versions (
      household_id, timezone_name, effective_at, timezone_revision
    ) values (v_household, 'UTC', clock_timestamp() - interval '40 days', 1);
    insert into public.gamification_household_participation (
      owner_account_id, household_id, state, participation_revision, effective_at
    ) values (v_actor, v_household, 'enabled', 1, clock_timestamp() - interval '40 days');
    insert into public.gamification_household_intervals (
      owner_account_id, household_id, start_revision, started_at, timezone_revision
    ) values (v_actor, v_household, 1, clock_timestamp() - interval '40 days', 1);

    -- Definition und aktive Instance (immutable Snapshot).
    insert into public.gamification_private_challenge_definitions (
      definition_id, definition_version, allowed_source_types, target, unit,
      start_at, end_at
    ) values (
      v_definition, 1, v_types, v_target, 'active_meal_logs', v_start, v_end
    );
    insert into public.gamification_private_challenge_instances (
      owner_account_id, definition_id, definition_version, allowed_source_types,
      target, unit, start_at, end_at, timezone_name, state, progress
    ) values (
      v_actor, v_definition, 1, v_types, v_target, 'active_meal_logs',
      v_start, v_end, 'UTC', 'active', 0
    )
    returning id into v_instance;

    v_c_before := ('c2000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 1), 12, '0'))::uuid;
    v_c_in1 := ('c2000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid;
    v_c_in2 := ('c2000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 3), 12, '0'))::uuid;
    v_c_contrib := ('c2000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 4), 12, '0'))::uuid;
    v_c_late := ('c2000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 5), 12, '0'))::uuid;
    v_c_foreign := ('c2000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 6), 12, '0'))::uuid;

    if v_case = 0 then
      -- Fensterzaehlung: vor Start, innen x2, Contribution innen, spaet innen,
      -- fremd innen.
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_before, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 1), 12, '0'))::uuid,
        'complete', (current_date - 25 + interval '12 hours')::timestamptz);
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_in1, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid,
        'complete', (current_date - 15 + interval '12 hours')::timestamptz);
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_in2, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 3), 12, '0'))::uuid,
        'complete', (current_date - 12 + interval '12 hours')::timestamptz);
      perform tests.p9_emit(v_actor, v_household, 'cooking_session_completed',
        v_c_contrib, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 4), 12, '0'))::uuid,
        'complete', (current_date - 14 + interval '12 hours')::timestamptz);
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_late, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 5), 12, '0'))::uuid,
        'complete', (current_date - 7 + interval '12 hours')::timestamptz);
      perform tests.p9_emit(v_foreign, null, 'private_meal_log_saved',
        v_c_foreign, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 6), 12, '0'))::uuid,
        'complete', (current_date - 15 + interval '13 hours')::timestamptz);

      select instance.progress, instance.state into v_progress, v_state
      from public.gamification_private_challenge_instances as instance
      where instance.id = v_instance;
      insert into p9_results values (
        i, v_case,
        case
          when i % 3 = 0 then 3
          when i % 3 = 1 then 1
          else 4
        end,
        v_progress,
        case
          when i % 3 = 1 then 'active'
          else 'completed'
        end,
        v_state,
        true
      );
    elsif v_case = 1 then
      -- Reversal/Restoration im Fenster.
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_in1, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid,
        'complete', (current_date - 15 + interval '12 hours')::timestamptz);
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_in2, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 3), 12, '0'))::uuid,
        'complete', (current_date - 12 + interval '12 hours')::timestamptz);
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_in2, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 7), 12, '0'))::uuid,
        'reverse', (current_date - 11 + interval '12 hours')::timestamptz);
      select instance.progress, instance.state into v_rev_progress, v_rev_state
      from public.gamification_private_challenge_instances as instance
      where instance.id = v_instance;
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_in2, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 8), 12, '0'))::uuid,
        'restore', (current_date - 10 + interval '12 hours')::timestamptz);
      select instance.progress, instance.state into v_progress, v_state
      from public.gamification_private_challenge_instances as instance
      where instance.id = v_instance;
      insert into p9_results values (
        i, v_case, 2, v_progress, 'completed', v_state,
        v_rev_progress = 1 and v_rev_state = 'active'
      );
    elsif v_case = 2 then
      -- Freeze bei Ende: Ziel erreicht, dann end_at in die Vergangenheit
      -- (verstrichene Zeit simuliert), danach Reversal ohne Wirkung.
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_in1, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid,
        'complete', (current_date - 15 + interval '12 hours')::timestamptz);
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_in2, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 3), 12, '0'))::uuid,
        'complete', (current_date - 12 + interval '12 hours')::timestamptz);
      update public.gamification_private_challenge_instances as instance
      set end_at = current_date - 1
      where instance.id = v_instance;
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_in2, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 7), 12, '0'))::uuid,
        'reverse', (current_date - 11 + interval '12 hours')::timestamptz);
      select instance.progress, instance.state, instance.frozen_at
        into v_progress, v_state, v_frozen
      from public.gamification_private_challenge_instances as instance
      where instance.id = v_instance;
      insert into p9_results values (
        i, v_case, 2, v_progress, 'completed', v_state,
        v_frozen is not null
      );
    elsif v_case = 3 then
      -- Leave: Fortschritt eingefroren, spaetere Quellen ohne Wirkung.
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_in1, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid,
        'complete', (current_date - 15 + interval '12 hours')::timestamptz);
      perform tests.authenticate_as(v_actor);
      v_result := public.apply_gamification_command(
        ('a6000000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid,
        jsonb_build_object('kind', 'private_challenge.leave', 'instanceId', v_instance::text)
      );
      perform tests.as_postgres();
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_in2, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 3), 12, '0'))::uuid,
        'complete', (current_date - 12 + interval '12 hours')::timestamptz);
      select instance.progress, instance.state, instance.frozen_at
        into v_progress, v_state, v_frozen
      from public.gamification_private_challenge_instances as instance
      where instance.id = v_instance;
      insert into p9_results values (
        i, v_case, 1, v_progress, 'left', v_state,
        v_frozen is not null
      );
    else
      -- Reset + Opt-out: alte Instance left+eingefroren, neue available mit
      -- eigenem Start; Opt-out verschiebt available nicht.
      perform tests.p9_emit(v_actor, v_household, 'private_meal_log_saved',
        v_c_in1, ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid,
        'complete', (current_date - 15 + interval '12 hours')::timestamptz);
      perform tests.authenticate_as(v_actor);
      v_result := public.apply_gamification_command(
        ('a6000000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid,
        jsonb_build_object('kind', 'private_challenge.reset', 'instanceId', v_instance::text)
      );
      v_new_instance := (v_result -> 'response' ->> 'newInstanceId')::uuid;
      perform public.apply_gamification_command(
        ('a6010000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid,
        '{"kind":"personal_participation.disable"}'::jsonb
      );
      perform tests.as_postgres();
      select instance.state into v_state
      from public.gamification_private_challenge_instances as instance
      where instance.id = v_instance;
      select instance.progress into v_progress
      from public.gamification_private_challenge_instances as instance
      where instance.id = v_new_instance;
      select instance.state into v_rev_state
      from public.gamification_private_challenge_instances as instance
      where instance.id = v_new_instance;
      insert into p9_results values (
        i, v_case, 0, v_progress, 'left', v_state,
        v_rev_state = 'available'
      );
    end if;
  end loop;
end;
$$;

select is(
  (select count(*) from p9_results),
  100::bigint,
  '100 private Challenge Instances wurden geliefert'
);
select is(
  (select count(*) from p9_results where actual_progress is distinct from expected_progress),
  0::bigint,
  'Progress zaehlt nur eigene erlaubte Quellen im halb-offenen Fenster'
);
select is(
  (select count(*) from p9_results where actual_state is distinct from expected_state),
  0::bigint,
  'Freeze, Leave, Reset und Completion folgen dem Fensterstand'
);
select is(
  (select count(*) from p9_results where not detail_ok),
  0::bigint,
  'Reversal/Restoration vor Ende, Reset erzeugt neue available Instance'
);
select is(
  (select count(*)
   from public.gamification_private_challenge_inputs as input
   join public.gamification_source_outcomes as outcome
     on outcome.id = input.source_outcome_id
   where input.state = 'active'
     and outcome.scope_type = 'account'
     and outcome.scope_id <> input.owner_account_id),
  0::bigint,
  'Fremde Accounts erzeugen niemals Challenge-Inputs'
);
select is(
  (select count(*)
   from public.gamification_private_challenge_inputs as input
   join public.gamification_source_outcomes as outcome
     on outcome.id = input.source_outcome_id
   where input.state = 'active'
     and outcome.scope_type = 'household'
     and not exists (
       select 1
       from public.gamification_personal_contributions as contribution
       where contribution.outcome_id = outcome.id
         and contribution.owner_account_id = input.owner_account_id
         and contribution.state = 'active'
     )),
  0::bigint,
  'Household Inputs nur ueber eine eigene aktive Contribution'
);
select is(
  (select count(*)
   from public.gamification_private_challenge_inputs as input
   join public.gamification_private_challenge_instances as instance
     on instance.id = input.instance_id
   join public.gamification_source_outcomes as outcome
     on outcome.id = input.source_outcome_id
   where input.state = 'active'
     and (outcome.occurred_at < instance.start_at
          or outcome.occurred_at >= instance.end_at)),
  0::bigint,
  'Keine aktiven Inputs vor dem Start oder ab dem Ende (halb-offen)'
);
select is(
  (select count(*)
   from public.gamification_private_challenge_inputs as input
   join public.gamification_private_challenge_instances as instance
     on instance.id = input.instance_id
   join public.gamification_source_outcomes as outcome
     on outcome.id = input.source_outcome_id
   where input.state = 'active'
     and not (outcome.source_type = any(instance.allowed_source_types))),
  0::bigint,
  'Nicht erlaubte Quellen (inkl. Household Aggregate) zaehlen nicht'
);
select is(
  (select count(*)
   from public.gamification_private_challenge_instances as instance
   where instance.owner_account_id in (
     select ('a2000000-0000-4000-8000-' || lpad(to_hex(g.i), 12, '0'))::uuid
     from generate_series(1, 100) as g(i)
   )
   and instance.state = 'completed'
   and instance.frozen_at is not null
   and instance.progress < instance.target),
  0::bigint,
  'Eingefrorene Completed-Snapshots erfuellen immer das Ziel'
);

select * from finish();
rollback;

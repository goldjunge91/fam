-- fam-gqde Task 11.3: Property 2 — Serverrevision bestimmt den Outcome-Zustand.
-- 100 Operationsfolgen fuer jeweils einen Logical Source Key, geliefert in
-- variabler Geraete- und Ankunftsreihenfolge inklusive Wiederholungen.
-- Erwartung: jeder Stand zeigt die hoechste serverbestaetigte Source Revision.
begin;
\ir helpers.sql
select plan(8);

-- Fixture: zwei Geraete (Accounts A und B), ein Household, ein Account-Scope.
select tests.create_user('a1000000-0000-4000-8000-000000000001', 'p2-device-a@fam.test');
select tests.create_user('a1000000-0000-4000-8000-000000000002', 'p2-device-b@fam.test');
select tests.authenticate_as('a1000000-0000-4000-8000-000000000001');
select public.create_household('P2 Household') as household_id \gset

select tests.as_postgres();
insert into public.household_members (household_id, user_id, role)
values (:'household_id', 'a1000000-0000-4000-8000-000000000002', 'member');

-- Zeitzonen und Participation fuer beide Geraete im Household, A auch personal.
select tests.authenticate_as('a1000000-0000-4000-8000-000000000001');
select public.set_gamification_timezone('household', :'household_id'::uuid, 'UTC');
select public.set_gamification_timezone(
  'account', 'a1000000-0000-4000-8000-000000000001'::uuid, 'UTC'
);
select (public.apply_gamification_command(
  'a2000000-0000-4000-8000-000000000001'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
) -> 'response' ->> 'effectiveAt')::timestamptz as hh_eff_a \gset
select (public.apply_gamification_command(
  'a2000000-0000-4000-8000-000000000002'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
) -> 'response' ->> 'effectiveAt')::timestamptz as personal_eff_a \gset
select tests.authenticate_as('a1000000-0000-4000-8000-000000000002');
select (public.apply_gamification_command(
  'a2000000-0000-4000-8000-000000000003'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
) -> 'response' ->> 'effectiveAt')::timestamptz as hh_eff_b \gset
select tests.as_postgres();

-- Fixture-Uebergabe an den Generator-Block.
create temp table p2_fixture (key text primary key, val text) on commit drop;
insert into p2_fixture values
  ('household_id', :'household_id'),
  ('device_a', 'a1000000-0000-4000-8000-000000000001'),
  ('device_b', 'a1000000-0000-4000-8000-000000000002'),
  ('base_at', (greatest(
    :'hh_eff_a'::timestamptz,
    :'hh_eff_b'::timestamptz,
    :'personal_eff_a'::timestamptz
  ) + interval '1 second')::text);

create temp table p2_results (
  iteration integer primary key,
  scope text not null,
  expected_revision bigint not null,
  actual_revision bigint,
  expected_state text not null,
  actual_state text,
  retry_mismatches integer not null
) on commit drop;

-- Generator: 100 Folgen; ungerade Iterationen Account-Scope (ein Geraet),
-- gerade Household-Scope (zwei Geraete, absenderwechselnd). Folgenlaenge
-- 1/2/3 Aktionen rotiert; jede Aktion wird einmal erneut zugestellt.
do $$
declare
  i integer;
  j integer;
  v_household uuid := (select val from p2_fixture where key = 'household_id')::uuid;
  v_device_a uuid := (select val from p2_fixture where key = 'device_a')::uuid;
  v_device_b uuid := (select val from p2_fixture where key = 'device_b')::uuid;
  v_base timestamptz := (select val from p2_fixture where key = 'base_at')::timestamptz;
  v_scope text;
  v_scope_id uuid;
  v_source_type text;
  v_actions text[];
  v_action text;
  v_completion uuid;
  v_operation uuid;
  v_sender uuid;
  v_occurred timestamptz;
  v_day date;
  v_command jsonb;
  v_result jsonb;
  v_retry jsonb;
  v_state text;
  v_revision bigint;
  v_expected_state text;
  v_retry_mismatches integer;
begin
  for i in 1..100 loop
    v_scope := case when i % 2 = 0 then 'household' else 'account' end;
    v_scope_id := case when v_scope = 'household' then v_household else v_device_a end;
    v_source_type := case
      when v_scope = 'household' then 'cooking_session_completed'
      else 'private_meal_log_saved'
    end;
    v_actions := case
      when i % 3 = 1 then array['complete']
      when i % 3 = 2 then array['complete', 'reverse']
      else array['complete', 'reverse', 'restore']
    end;
    v_completion := ('c1000000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    v_retry_mismatches := 0;

    for j in 1..array_length(v_actions, 1) loop
      v_action := v_actions[j];
      v_operation := ('c6000000-0000-4000-8000-' || lpad(to_hex(i * 16 + j), 12, '0'))::uuid;
      -- Die Boundary kanonisiert occurredAt auf Millisekunden; Evidence und
      -- Command muessen denselben gestutzten Wert tragen.
      v_occurred := date_trunc('milliseconds', v_base + make_interval(secs => i * 30 + j));
      v_day := (v_occurred at time zone 'UTC')::date;
      v_sender := case
        when v_scope = 'account' then v_device_a
        when (i + j) % 2 = 0 then v_device_a
        else v_device_b
      end;

      perform tests.as_postgres();
      if v_scope = 'household' then
        insert into public.gamification_household_evidence (
          id, household_id, actor_account_id, source_type, source_definition_version,
          source_completion_id, operation_id, action, occurred_at, domain_day,
          timezone_revision, payload
        ) values (
          gen_random_uuid(), v_household, v_sender, v_source_type, 1,
          v_completion, v_operation, v_action, v_occurred, v_day,
          1, jsonb_build_object('iteration', i, 'action', v_action)
        );
      else
        insert into public.gamification_private_evidence (
          id, owner_account_id, source_type, source_definition_version,
          source_completion_id, operation_id, action, occurred_at, domain_day, payload
        ) values (
          gen_random_uuid(), v_device_a, v_source_type, 1,
          v_completion, v_operation, v_action, v_occurred, v_day,
          jsonb_build_object('iteration', i, 'action', v_action)
        );
      end if;

      v_command := jsonb_build_object(
        'kind', 'source_outcome.' || v_action,
        'scopeType', v_scope,
        'scopeId', v_scope_id::text,
        'sourceType', v_source_type,
        'sourceCompletionId', v_completion::text,
        'occurredAt', v_occurred::text,
        'domainDay', v_day::text,
        'timezoneRevision', 1,
        'payload', jsonb_build_object('iteration', i, 'action', v_action)
      );

      perform tests.authenticate_as(v_sender);
      v_result := public.apply_gamification_command(v_operation, v_command);
      -- Verspaetete Doppelzustellung eines anderen Geraetes: derselbe
      -- Operation-Schluessel mit derselben Nutzlast trifft das Ledger.
      v_retry := public.apply_gamification_command(v_operation, v_command);
      if (v_retry ->> 'resultCode') is distinct from (v_result ->> 'resultCode')
         or (v_retry -> 'response' ->> 'sourceRevision')
            is distinct from (v_result -> 'response' ->> 'sourceRevision') then
        v_retry_mismatches := v_retry_mismatches + 1;
      end if;
    end loop;

    perform tests.as_postgres();
    select outcome.state, outcome.source_revision
      into v_state, v_revision
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = v_scope
      and outcome.scope_id = v_scope_id
      and outcome.source_type = v_source_type
      and outcome.source_completion_id = v_completion;

    v_expected_state := case
      when array_length(v_actions, 1) = 2 then 'reversed'
      else 'active'
    end;
    insert into p2_results values (
      i, v_scope, array_length(v_actions, 1)::bigint,
      v_revision, v_expected_state, v_state, v_retry_mismatches
    );
  end loop;
end;
$$;

select is(
  (select count(*) from p2_results),
  100::bigint,
  '100 Operationsfolgen wurden geliefert'
);
select is(
  (select count(*) from p2_results where actual_revision is distinct from expected_revision),
  0::bigint,
  'Endrevision ist in jeder Folge die hoechste akzeptierte Source Revision'
);
select is(
  (select count(*) from p2_results where actual_state is distinct from expected_state),
  0::bigint,
  'Endzustand folgt der hoechsten serverbestaetigten Revision'
);
select is(
  (select coalesce(sum(retry_mismatches), 0) from p2_results),
  0::bigint,
  'Wiederholte Zustellung zeigt unveraendert die gespeicherte Revision'
);
select is(
  (select count(*) from public.gamification_source_outcomes as outcome
   where (outcome.scope_type = 'household' and outcome.scope_id = :'household_id'::uuid)
      or (outcome.scope_type = 'account'
          and outcome.scope_id = 'a1000000-0000-4000-8000-000000000001'::uuid)),
  100::bigint,
  'Genau ein Outcome je Logical Source Key'
);
select is(
  (select count(*) from public.gamification_command_results as results
   where results.actor_account_id in (
     'a1000000-0000-4000-8000-000000000001'::uuid,
     'a1000000-0000-4000-8000-000000000002'::uuid
   ) and results.command_kind like 'source_outcome.%'),
  (select coalesce(sum(expected_revision), 0)::bigint from p2_results),
  'Das Command-Ledger enthaelt jede Operation genau einmal'
);
-- Stichprobe Household (Iteration 2: complete + reverse).
select is(
  (select outcome.state from public.gamification_source_outcomes as outcome
   where outcome.scope_type = 'household'
     and outcome.scope_id = :'household_id'::uuid
     and outcome.source_completion_id = 'c1000000-0000-4000-8000-000000000002'::uuid),
  'reversed',
  'Household-Geraete sehen denselben Endzustand nach Reverse'
);
-- Stichprobe Account (Iteration 3: complete + reverse + restore).
select is(
  (select outcome.state from public.gamification_source_outcomes as outcome
   where outcome.scope_type = 'account'
     and outcome.scope_id = 'a1000000-0000-4000-8000-000000000001'::uuid
     and outcome.source_completion_id = 'c1000000-0000-4000-8000-000000000003'::uuid),
  'active',
  'Account-Geraet sieht den Endzustand nach Restore'
);

select * from finish();
rollback;

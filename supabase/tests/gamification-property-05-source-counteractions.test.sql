-- fam-gqde Task 11.6: Property 5 — Source-Gegenwege behalten die logische Quelle.
-- 100 Sequenzfolds ueber alle sechs Source Types mit Completion, Reversal,
-- Restoration, Edit (Reverse + neue Completion ID) und Retry in variabler
-- Reihenfolge. Erwartung: ein fachlicher Vorgang haelt genau eine logische
-- Reward-Quelle; nie zwei aktive Wirkungen; neue Vorgaenge tragen neue
-- Completion IDs.
\ir helpers.sql
begin;
select plan(7);

select tests.create_user('a1300000-0000-4000-8000-000000000001', 'p5-account@fam.test');
select tests.authenticate_as('a1300000-0000-4000-8000-000000000001');
select public.create_household('P5 Household') as household_id \gset
select public.set_gamification_timezone(
  'account', 'a1300000-0000-4000-8000-000000000001'::uuid, 'UTC'
);
select public.set_gamification_timezone('household', :'household_id'::uuid, 'UTC');
select public.apply_gamification_command(
  'a2300000-0000-4000-8000-000000000001'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
);
select public.apply_gamification_command(
  'a2300000-0000-4000-8000-000000000002'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
);
select tests.as_postgres();

create temp table p5_fixture (key text primary key, val text) on commit drop;
insert into p5_fixture values
  ('household_id', :'household_id'),
  ('base', (clock_timestamp() + interval '2 seconds')::text);

create temp table p5_results (
  iteration integer primary key,
  source_type text not null,
  delivered_ops integer not null,
  expected_active integer not null,
  actual_active integer,
  expected_revision_total bigint not null,
  actual_revision_total bigint,
  expected_rows integer not null,
  actual_rows integer,
  retry_mismatches integer not null
) on commit drop;

do $$
declare
  i integer;
  j integer;
  v_actor uuid := 'a1300000-0000-4000-8000-000000000001';
  v_household uuid := (select val from p5_fixture where key = 'household_id')::uuid;
  v_base timestamptz := (select val from p5_fixture where key = 'base')::timestamptz;
  v_types text[] := array[
    'cooking_session_completed', 'shopping_run_completed', 'meal_plan_completed',
    'inventory_consumed', 'recipe_contributed', 'private_meal_log_saved'
  ];
  v_source_type text;
  v_scope text;
  v_scope_id uuid;
  v_pattern integer;
  v_steps text[];
  v_step text;
  v_action text;
  v_c_index integer;
  v_c1 uuid;
  v_c2 uuid;
  v_completion uuid;
  v_operation uuid;
  v_occurred timestamptz;
  v_command jsonb;
  v_result jsonb;
  v_retry jsonb;
  v_retry_target jsonb;
  v_retry_operation uuid;
  v_retry_mismatches integer;
  v_expected_active integer;
  v_expected_rev_total bigint;
  v_expected_rows integer;
  v_actual_active integer;
  v_actual_rev_total bigint;
  v_actual_rows integer;
begin
  for i in 1..100 loop
    v_source_type := v_types[i % 6 + 1];
    v_scope := case when v_source_type = 'private_meal_log_saved' then 'account' else 'household' end;
    v_scope_id := case when v_scope = 'household' then v_household else v_actor end;
    v_pattern := i % 4;
    v_c1 := ('c1300000-0000-4000-8000-' || lpad(to_hex(i * 2), 12, '0'))::uuid;
    v_c2 := ('c1300000-0000-4000-8000-' || lpad(to_hex(i * 2 + 1), 12, '0'))::uuid;

    -- Schrittliste: Aktion:Completion-Index. Pattern 0/1 Gegenwege, 2 Edit,
    -- 3 Edit mit vollem Zyklus (i%8<4) oder endend reversed (i%8>=4).
    v_steps := case
      when v_pattern = 0 then array['complete:1', 'reverse:1', 'restore:1']
      when v_pattern = 1 then array['complete:1', 'reverse:1', 'restore:1']
      when v_pattern = 2 then array['complete:1', 'reverse:1', 'complete:2']
      when i % 8 < 4 then array['complete:1', 'reverse:1', 'complete:2', 'reverse:2', 'restore:2']
      else array['complete:1', 'reverse:1', 'complete:2', 'reverse:2']
    end;
    v_expected_active := case when v_pattern = 3 and i % 8 >= 4 then 0 else 1 end;
    v_expected_rows := case when v_pattern in (0, 1) then 1 else 2 end;
    v_expected_rev_total := case
      when v_pattern in (0, 1) then 3
      when v_pattern = 2 then 3
      when i % 8 < 4 then 5
      else 4
    end;

    v_retry_mismatches := 0;
    for j in 1..array_length(v_steps, 1) loop
      v_step := v_steps[j];
      v_action := split_part(v_step, ':', 1);
      v_c_index := split_part(v_step, ':', 2)::integer;
      v_completion := case when v_c_index = 1 then v_c1 else v_c2 end;
      v_operation := ('c6300000-0000-4000-8000-' || lpad(to_hex(i * 16 + j), 12, '0'))::uuid;
      v_occurred := date_trunc('milliseconds', v_base + make_interval(secs => i * 60 + j));

      perform tests.as_postgres();
      if v_scope = 'household' then
        insert into public.gamification_household_evidence (
          id, household_id, actor_account_id, source_type, source_definition_version,
          source_completion_id, operation_id, action, occurred_at, domain_day,
          timezone_revision, payload
        ) values (
          gen_random_uuid(), v_household, v_actor, v_source_type, 1,
          v_completion, v_operation, v_action, v_occurred,
          (v_occurred at time zone 'UTC')::date, 1,
          jsonb_build_object('iteration', i, 'step', j)
        );
      else
        insert into public.gamification_private_evidence (
          id, owner_account_id, source_type, source_definition_version,
          source_completion_id, operation_id, action, occurred_at, domain_day, payload
        ) values (
          gen_random_uuid(), v_actor, v_source_type, 1,
          v_completion, v_operation, v_action, v_occurred,
          (v_occurred at time zone 'UTC')::date,
          jsonb_build_object('iteration', i, 'step', j)
        );
      end if;

      v_command := jsonb_build_object(
        'kind', 'source_outcome.' || v_action,
        'scopeType', v_scope,
        'scopeId', v_scope_id::text,
        'sourceType', v_source_type,
        'sourceCompletionId', v_completion::text,
        'occurredAt', v_occurred::text,
        'domainDay', ((v_occurred at time zone 'UTC')::date)::text,
        'timezoneRevision', 1,
        'payload', jsonb_build_object('iteration', i, 'step', j)
      );

      perform tests.authenticate_as(v_actor);
      v_result := public.apply_gamification_command(v_operation, v_command);
      -- Retry je Pattern: p0 nach complete (j=1), p1 nach reverse (j=2),
      -- p2/p3 nach dem letzten Schritt.
      if (v_pattern = 0 and j = 1)
         or (v_pattern = 1 and j = 2)
         or (v_pattern >= 2 and j = array_length(v_steps, 1)) then
        v_retry := public.apply_gamification_command(v_operation, v_command);
        if (v_retry ->> 'resultCode') is distinct from (v_result ->> 'resultCode')
           or (v_retry -> 'response' ->> 'sourceRevision')
              is distinct from (v_result -> 'response' ->> 'sourceRevision') then
          v_retry_mismatches := v_retry_mismatches + 1;
        end if;
      end if;
    end loop;

    perform tests.as_postgres();
    select count(*) filter (where outcome.state = 'active'),
           coalesce(sum(outcome.source_revision), 0),
           count(*)
      into v_actual_active, v_actual_rev_total, v_actual_rows
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = v_scope
      and outcome.scope_id = v_scope_id
      and outcome.source_type = v_source_type
      and outcome.source_completion_id in (v_c1, v_c2);

    insert into p5_results values (
      i, v_source_type, array_length(v_steps, 1),
      v_expected_active, v_actual_active,
      v_expected_rev_total, v_actual_rev_total,
      v_expected_rows, v_actual_rows,
      v_retry_mismatches
    );
  end loop;
end;
$$;

select is(
  (select count(*) from p5_results),
  100::bigint,
  '100 Sequenzfolds ueber alle sechs Source Types wurden geliefert'
);
select is(
  (select coalesce(sum(retry_mismatches), 0) from p5_results),
  0::bigint,
  'Retries behalten dieselbe logische Quelle ohne neue Revision'
);
select is(
  (select count(*) from p5_results where actual_active is distinct from expected_active),
  0::bigint,
  'Keine zweite aktive Wirkung je fachlichem Vorgang'
);
select is(
  (select count(*) from p5_results
   where actual_revision_total is distinct from expected_revision_total),
  0::bigint,
  'Revisionssumme folgt nur akzeptierten Uebergaengen'
);
select is(
  (select count(*) from p5_results where actual_rows is distinct from expected_rows),
  0::bigint,
  'Edit erzeugt genau eine neue Completion ID (keine verlorene, keine doppelte)'
);
select is(
  (select count(*) from public.gamification_command_results as results
   where results.actor_account_id = 'a1300000-0000-4000-8000-000000000001'::uuid
     and results.command_kind like 'source_outcome.%'),
  (select coalesce(sum(delivered_ops), 0)::bigint from p5_results),
  'Ledger enthaelt jede gelieferte Operation genau einmal (Retries ausgenommen)'
);
-- Stichprobe Edit (Iteration 2: complete:1, reverse:1, complete:2).
select is(
  (select string_agg(outcome.state || ':' || outcome.source_revision, '>' order by outcome.source_completion_id)
   from public.gamification_source_outcomes as outcome
   where outcome.source_completion_id in (
     'c1300000-0000-4000-8000-000000000004'::uuid,
     'c1300000-0000-4000-8000-000000000005'::uuid
   )),
  'reversed:2>active:1',
  'Edit: alter Vorgang reversed mit Revision 2, neuer Vorgang aktiv mit eigener Revision 1'
);

select * from finish();
rollback;

-- fam-gqde Task 14.2: Property 12 — Personal Active Days deduplizieren Outcomes.
-- 100 Mengen aktiver privater Sources und Contributions, jede Iteration auf
-- einem eigenen Account Day (synthetische Historie, 200 Tage zurueck).
-- Erwartung: mehrere qualifizierende Outcomes an einem Account Day erzeugen
-- genau einen Personal Active Day; Reversal bei verbleibender aktiver Quelle
-- haelt den Tag, Restoration erzeugt keinen zweiten Day-Key.
\ir helpers.sql
begin;
select plan(6);

select tests.create_user('a1700000-0000-4000-8000-000000000001', 'p12-account@fam.test');
select tests.authenticate_as('a1700000-0000-4000-8000-000000000001');
select public.create_household('P12 Household') as household_id \gset
select tests.as_postgres();

-- Synthetische Historie: Zeitversionen, Participation und Intervalle beginnen
-- vor 200 Tagen, damit jede Iteration einen eigenen vergangenen Tag erhaelt.
insert into public.gamification_account_timezone_versions (
  owner_account_id, timezone_name, effective_at, timezone_revision
) values (
  'a1700000-0000-4000-8000-000000000001'::uuid, 'UTC',
  clock_timestamp() - interval '200 days', 1
);
insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
) values (
  :'household_id'::uuid, 'UTC',
  clock_timestamp() - interval '200 days', 1
);
insert into public.gamification_personal_participation (
  owner_account_id, state, participation_revision, effective_at
) values (
  'a1700000-0000-4000-8000-000000000001'::uuid, 'enabled', 1,
  clock_timestamp() - interval '200 days'
);
insert into public.gamification_personal_intervals (
  owner_account_id, start_revision, started_at, timezone_revision
) values (
  'a1700000-0000-4000-8000-000000000001'::uuid, 1,
  clock_timestamp() - interval '200 days', 1
);
insert into public.gamification_household_participation (
  owner_account_id, household_id, state, participation_revision, effective_at
) values (
  'a1700000-0000-4000-8000-000000000001'::uuid, :'household_id'::uuid,
  'enabled', 1, clock_timestamp() - interval '200 days'
);
insert into public.gamification_household_intervals (
  owner_account_id, household_id, start_revision, started_at, timezone_revision
) values (
  'a1700000-0000-4000-8000-000000000001'::uuid, :'household_id'::uuid, 1,
  clock_timestamp() - interval '200 days', 1
);

create temp table p12_results (
  iteration integer primary key,
  day date not null,
  sources integer not null,
  reversed boolean not null,
  restored boolean not null,
  expected_state text not null,
  actual_state text,
  day_rows integer
) on commit drop;

create temp table p12_fixture (key text primary key, val text) on commit drop;
insert into p12_fixture values ('household_id', :'household_id');

do $$
declare
  i integer;
  j integer;
  k integer;
  v_actor uuid := 'a1700000-0000-4000-8000-000000000001';
  v_household uuid := (select val from p12_fixture where key = 'household_id')::uuid;
  v_types text[] := array[
    'private_meal_log_saved', 'cooking_session_completed', 'recipe_contributed'
  ];
  v_source_type text;
  v_scope text;
  v_scope_id uuid;
  v_day date;
  v_occurred timestamptz;
  v_completions uuid[] := array[]::uuid[];
  v_completion uuid;
  v_operation uuid;
  v_command jsonb;
  v_reversed boolean;
  v_restored boolean;
  v_expected text;
  v_actual text;
  v_rows integer;
begin
  for i in 1..100 loop
    k := 1 + i % 3;
    v_day := (clock_timestamp() - interval '200 days' + (i || ' days')::interval)::date;
    v_completions := array[]::uuid[];
    v_reversed := i % 2 = 0;
    v_restored := i % 4 = 0;

    -- Completion aller k Sources am selben Account Day.
    for j in 1..k loop
      v_source_type := v_types[j];
      v_scope := case when v_source_type = 'private_meal_log_saved' then 'account' else 'household' end;
      v_scope_id := case when v_scope = 'account' then v_actor else v_household end;
      v_completion := ('c1700000-0000-4000-8000-' || lpad(to_hex(i * 16 + j), 12, '0'))::uuid;
      v_completions := v_completions || v_completion;
      v_operation := ('c6700000-0000-4000-8000-' || lpad(to_hex(i * 16 + j), 12, '0'))::uuid;
      v_occurred := (v_day + interval '12 hours' + (j || ' seconds')::interval)::timestamptz;

      if v_scope = 'household' then
        insert into public.gamification_household_evidence (
          id, household_id, actor_account_id, source_type, source_definition_version,
          source_completion_id, operation_id, action, occurred_at, domain_day,
          timezone_revision, payload
        ) values (
          gen_random_uuid(), v_household, v_actor, v_source_type, 1,
          v_completion, v_operation, 'complete', v_occurred, v_day, 1,
          jsonb_build_object('iteration', i, 'source', j)
        );
      else
        insert into public.gamification_private_evidence (
          id, owner_account_id, source_type, source_definition_version,
          source_completion_id, operation_id, action, occurred_at, domain_day, payload
        ) values (
          gen_random_uuid(), v_actor, v_source_type, 1,
          v_completion, v_operation, 'complete', v_occurred, v_day,
          jsonb_build_object('iteration', i, 'source', j)
        );
      end if;
      v_command := jsonb_build_object(
        'kind', 'source_outcome.complete',
        'scopeType', v_scope,
        'scopeId', v_scope_id::text,
        'sourceType', v_source_type,
        'sourceCompletionId', v_completion::text,
        'occurredAt', v_occurred::text,
        'domainDay', v_day::text,
        'timezoneRevision', 1,
        'payload', jsonb_build_object('iteration', i, 'source', j)
      );
      perform tests.authenticate_as(v_actor);
      perform public.apply_gamification_command(v_operation, v_command);
      perform tests.as_postgres();
    end loop;

    -- Reversal und Restoration der ersten Quelle.
    if v_reversed or v_restored then
      v_source_type := v_types[1];
      v_operation := ('c6710000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
      v_occurred := (v_day + interval '12 hours' + interval '1 seconds')::timestamptz;
      insert into public.gamification_private_evidence (
        id, owner_account_id, source_type, source_definition_version,
        source_completion_id, operation_id, action, occurred_at, domain_day, payload
      ) values (
        gen_random_uuid(), v_actor, v_source_type, 1,
        v_completions[1], v_operation, 'reverse', v_occurred, v_day,
        jsonb_build_object('iteration', i, 'source', 1)
      );
      v_command := jsonb_build_object(
        'kind', 'source_outcome.reverse',
        'scopeType', 'account',
        'scopeId', v_actor::text,
        'sourceType', v_source_type,
        'sourceCompletionId', v_completions[1]::text,
        'occurredAt', v_occurred::text,
        'domainDay', v_day::text,
        'timezoneRevision', 1,
        'payload', jsonb_build_object('iteration', i, 'source', 1)
      );
      perform tests.authenticate_as(v_actor);
      perform public.apply_gamification_command(v_operation, v_command);
      perform tests.as_postgres();
    end if;
    if v_restored then
      v_operation := ('c6720000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
      insert into public.gamification_private_evidence (
        id, owner_account_id, source_type, source_definition_version,
        source_completion_id, operation_id, action, occurred_at, domain_day, payload
      ) values (
        gen_random_uuid(), v_actor, v_types[1], 1,
        v_completions[1], v_operation, 'restore', v_occurred, v_day,
        jsonb_build_object('iteration', i, 'source', 1)
      );
      v_command := jsonb_build_object(
        'kind', 'source_outcome.restore',
        'scopeType', 'account',
        'scopeId', v_actor::text,
        'sourceType', v_types[1],
        'sourceCompletionId', v_completions[1]::text,
        'occurredAt', v_occurred::text,
        'domainDay', v_day::text,
        'timezoneRevision', 1,
        'payload', jsonb_build_object('iteration', i, 'source', 1)
      );
      perform tests.authenticate_as(v_actor);
      perform public.apply_gamification_command(v_operation, v_command);
      perform tests.as_postgres();
    end if;

    v_expected := case
      when v_restored then 'active'
      when v_reversed and k = 1 then 'inactive'
      else 'active'
    end;

    select max(active_day.state), count(*)
      into v_actual, v_rows
    from public.gamification_personal_active_days as active_day
    where active_day.owner_account_id = v_actor
      and active_day.domain_day = v_day;

    insert into p12_results values (
      i, v_day, k, v_reversed, v_restored, v_expected, v_actual, v_rows
    );
  end loop;
end;
$$;

select is(
  (select count(*) from p12_results),
  100::bigint,
  '100 Source-Mengen auf 100 eigenen Account Days wurden geliefert'
);
select is(
  (select count(*) from p12_results where actual_state is distinct from expected_state),
  0::bigint,
  'Genau ein Day-Key je Account Day mit korrektem Zustand'
);
select is(
  (select count(*) from p12_results where day_rows is distinct from 1),
  0::bigint,
  'Neue Source Types am selben Tag erzeugen keinen zweiten Day-Key'
);
select is(
  (select count(*) from (
     select active_day.domain_day
     from public.gamification_personal_active_days as active_day
     where active_day.owner_account_id = 'a1700000-0000-4000-8000-000000000001'::uuid
     group by active_day.domain_day
     having count(*) > 1
   ) as duplicates),
  0::bigint,
  'Kein Account Day existiert doppelt'
);
select is(
  (select count(*) from p12_results
   where reversed and not restored and sources > 1 and actual_state is distinct from 'active'),
  0::bigint,
  'Reversal bei verbleibender aktiver Quelle haelt den Tag aktiv'
);
select is(
  (select count(*) from public.gamification_source_outcomes as outcome
   where (outcome.scope_type = 'account'
          and outcome.scope_id = 'a1700000-0000-4000-8000-000000000001'::uuid)
      or (outcome.scope_type = 'household' and outcome.scope_id = :'household_id'::uuid)),
  (select coalesce(sum(sources), 0)::bigint from p12_results),
  'Sanity: genau ein Outcome je logischer Quelle (Reverse/Restore mutieren)'
);

select * from finish();
rollback;

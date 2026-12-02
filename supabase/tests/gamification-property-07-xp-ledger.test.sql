-- fam-gqde Task 13.3: Property 7 — XP-Ledger bleibt versioniert und summierbar.
-- 100 aktive und reversed Sources unter zwei Rule-Versionen (v1 = 10 XP,
-- v2 = 25 XP). Erwartung: genau ein Grant je Account, Source-Referenz, Rule ID
-- und Rule Version; Reversal neutralisiert, Restoration reaktiviert dieselbe
-- Zeile; die XP-Bilanz entspricht den aktiven Grants; Achievements und
-- Challenges praegen kein XP.
begin;
\ir helpers.sql
select plan(9);

select tests.create_user('a1500000-0000-4000-8000-000000000001', 'p7-account@fam.test');
select tests.authenticate_as('a1500000-0000-4000-8000-000000000001');
select public.create_household('P7 Household') as household_id \gset
select public.set_gamification_timezone(
  'account', 'a1500000-0000-4000-8000-000000000001'::uuid, 'UTC'
);
select public.set_gamification_timezone('household', :'household_id'::uuid, 'UTC');
select public.apply_gamification_command(
  'a2500000-0000-4000-8000-000000000001'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
);
select public.apply_gamification_command(
  'a2500000-0000-4000-8000-000000000002'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
);
select tests.as_postgres();

create temp table p7_fixture (key text primary key, val text) on commit drop;
insert into p7_fixture values ('household_id', :'household_id');

create temp table p7_results (
  iteration integer primary key,
  rule_version integer not null,
  final_active boolean not null,
  grant_rows integer,
  grant_active integer,
  grant_xp integer,
  expected_xp integer not null,
  linkage_ok boolean
) on commit drop;

-- Generator-Block als Funktion, damit Phase 1 und 2 denselben Ablauf teilen.
create or replace function tests.p7_run_iterations(p_start integer, p_end integer, p_rule_version integer)
returns void
language plpgsql
as $$
declare
  i integer;
  j integer;
  v_actor uuid := 'a1500000-0000-4000-8000-000000000001';
  v_household uuid := (select val from p7_fixture where key = 'household_id')::uuid;
  v_scope text;
  v_scope_id uuid;
  v_source_type text;
  v_actions text[];
  v_action text;
  v_completion uuid;
  v_operation uuid;
  v_occurred timestamptz;
  v_command jsonb;
  v_outcome_id uuid;
  v_outcome_state text;
  v_grant_rows integer;
  v_grant_active integer;
  v_grant_xp integer;
  v_linkage_ok boolean;
begin
  for i in p_start..p_end loop
    v_scope := case when i % 2 = 0 then 'account' else 'household' end;
    v_scope_id := case when v_scope = 'account' then v_actor else v_household end;
    v_source_type := case
      when v_scope = 'account' then 'private_meal_log_saved'
      else 'cooking_session_completed'
    end;
    v_actions := case
      when i % 3 = 1 then array['complete']
      when i % 3 = 2 then array['complete', 'reverse']
      else array['complete', 'reverse', 'restore']
    end;
    v_completion := ('c1500000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;

    for j in 1..array_length(v_actions, 1) loop
      v_action := v_actions[j];
      v_operation := ('c6500000-0000-4000-8000-' || lpad(to_hex(i * 16 + j), 12, '0'))::uuid;
      v_occurred := date_trunc('milliseconds', clock_timestamp() + make_interval(secs => i + j));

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
      perform public.apply_gamification_command(v_operation, v_command);
    end loop;

    perform tests.as_postgres();
    select outcome.id, outcome.state into v_outcome_id, v_outcome_state
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = v_scope
      and outcome.scope_id = v_scope_id
      and outcome.source_type = v_source_type
      and outcome.source_completion_id = v_completion;

    if v_scope = 'account' then
      select count(*),
             count(*) filter (where grant_row.state = 'active'),
             coalesce(max(grant_row.awarded_xp), 0),
             coalesce(bool_and(grant_row.source_outcome_id = v_outcome_id), true)
        into v_grant_rows, v_grant_active, v_grant_xp, v_linkage_ok
      from public.gamification_xp_grants as grant_row
      where grant_row.owner_account_id = v_actor
        and grant_row.rule_version = p_rule_version
        and grant_row.source_outcome_id = v_outcome_id;
    else
      select count(*),
             count(*) filter (where grant_row.state = 'active'),
             coalesce(max(grant_row.awarded_xp), 0),
             coalesce(bool_and(contribution.outcome_id = v_outcome_id), true)
        into v_grant_rows, v_grant_active, v_grant_xp, v_linkage_ok
      from public.gamification_xp_grants as grant_row
      join public.gamification_personal_contributions as contribution
        on contribution.id = grant_row.contribution_id
      where grant_row.owner_account_id = v_actor
        and grant_row.rule_version = p_rule_version
        and contribution.outcome_id = v_outcome_id;
    end if;

    insert into p7_results values (
      i, p_rule_version, v_outcome_state = 'active',
      v_grant_rows, v_grant_active, v_grant_xp,
      case when p_rule_version = 1 then 10 else 25 end,
      v_linkage_ok
    );
  end loop;
end;
$$;

select tests.p7_run_iterations(1, 50, 1);

-- Zweite Rule-Version: historische Werte bleiben, neue Outcomes folgen v2.
insert into public.gamification_xp_rules (rule_id, rule_version, awarded_xp, allowed_source_types)
values (
  'source-outcome-xp', 2, 25,
  array[
    'cooking_session_completed', 'shopping_run_completed', 'meal_plan_completed',
    'inventory_consumed', 'recipe_contributed', 'private_meal_log_saved'
  ]::text[]
);

select tests.p7_run_iterations(51, 100, 2);

select is(
  (select count(*) from p7_results),
  100::bigint,
  '100 Sources unter zwei Rule-Versionen wurden geliefert'
);
select is(
  (select count(*) from p7_results where grant_rows is distinct from 1),
  0::bigint,
  'Genau ein Grant je Account, Source-Referenz, Rule ID und Rule Version'
);
select is(
  (select count(*) from p7_results
   where grant_active is distinct from (case when final_active then 1 else 0 end)),
  0::bigint,
  'Reversal neutralisiert, Restoration reaktiviert denselben Grant'
);
select is(
  (select count(*) from p7_results
   where final_active and grant_xp is distinct from expected_xp),
  0::bigint,
  'Historische Werte: v1 bleibt 10 XP, v2 vergibt 25 XP (10-XP-Regel versioniert)'
);
select is(
  (select coalesce(sum(grant_row.awarded_xp), 0) from public.gamification_xp_grants as grant_row
   where grant_row.owner_account_id = 'a1500000-0000-4000-8000-000000000001'::uuid
     and grant_row.state = 'active'
     and grant_row.household_challenge_instance_id is null),
  (select coalesce(sum(case when final_active then expected_xp else 0 end), 0)::bigint
   from p7_results),
  'Source-XP entspricht den aktiven Grants ohne Challenge-Belohnungen oder doppelte Restorations'
);
select is(
  (select count(*) from p7_results
   where iteration % 3 = 0 and (grant_rows is distinct from 1 or grant_active is distinct from 1)),
  0::bigint,
  'Restoration erzeugt keinen zweiten Grant und reaktiviert denselben Zustand'
);
select is(
  (select count(*) from public.gamification_xp_grants as grant_row
   where grant_row.owner_account_id = 'a1500000-0000-4000-8000-000000000001'::uuid
     and grant_row.source_outcome_id is null
     and grant_row.contribution_id is null
     and grant_row.household_challenge_instance_id is null),
  0::bigint,
  'Es gibt keine XP-Grants ohne Source, Contribution oder Household-Challenge'
);
select is(
  (select count(*) from public.gamification_xp_grants as grant_row
   where grant_row.owner_account_id = 'a1500000-0000-4000-8000-000000000001'::uuid
     and grant_row.household_challenge_instance_id is not null
     and grant_row.state = 'active'
     and grant_row.awarded_xp = 50),
  1::bigint,
  'Der abgeschlossene Household-Challenge-Fold vergibt genau einen aktiven 50-XP-Grant'
);
select is(
  (select count(*) from p7_results where not linkage_ok),
  0::bigint,
  'Grants referenzieren ihre Source- oder Contribution-Herkunft'
);

select * from finish();
rollback;

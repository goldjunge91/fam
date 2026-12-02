-- fam-gqde Task 13.2: Property 6 — Personal Contributions bleiben accountweit privat.
-- 100 Household Outcomes mit getrennten Personal- und Household-Participation-
-- Intervallen: wechselnder Akteur (A/B), beide Participations aktiv, Personal
-- aus, Household aus, Fremder (C). Erwartung: eine eigene aktive Contribution
-- existiert nur, wenn beide Participation-Zustaende zum occurred_at aktiv
-- waren; niemals eine Contribution fuer das andere Mitglied.
begin;
\ir helpers.sql
select plan(8);

select tests.create_user('a1400000-0000-4000-8000-000000000001', 'p6-member-a@fam.test');
select tests.create_user('a1400000-0000-4000-8000-000000000002', 'p6-member-b@fam.test');
select tests.create_user('a1400000-0000-4000-8000-000000000003', 'p6-outsider@fam.test');
select tests.authenticate_as('a1400000-0000-4000-8000-000000000001');
select public.create_household('P6 Household') as household_id \gset
select tests.as_postgres();
insert into public.household_members (household_id, user_id, role)
values (:'household_id', 'a1400000-0000-4000-8000-000000000002', 'member');

select tests.authenticate_as('a1400000-0000-4000-8000-000000000001');
select public.set_gamification_timezone(
  'account', 'a1400000-0000-4000-8000-000000000001'::uuid, 'UTC'
);
select public.set_gamification_timezone('household', :'household_id'::uuid, 'UTC');
select public.apply_gamification_command(
  'a2400000-0000-4000-8000-000000000001'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
);
select public.apply_gamification_command(
  'a2400000-0000-4000-8000-000000000002'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
);
select tests.authenticate_as('a1400000-0000-4000-8000-000000000002');
select public.set_gamification_timezone(
  'account', 'a1400000-0000-4000-8000-000000000002'::uuid, 'UTC'
);
select public.apply_gamification_command(
  'a2400000-0000-4000-8000-000000000003'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
);
select public.apply_gamification_command(
  'a2400000-0000-4000-8000-000000000004'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
);
select tests.as_postgres();

create temp table p6_fixture (key text primary key, val text) on commit drop;
insert into p6_fixture values ('household_id', :'household_id');

create temp table p6_results (
  iteration integer primary key,
  case_index integer not null,
  actor text not null,
  expected_code text not null,
  actual_code text not null,
  outcome_ok boolean not null,
  contribution_actor_ok boolean not null,
  contribution_other_ok boolean not null,
  grant_linkage_ok boolean not null
) on commit drop;

do $$
declare
  i integer;
  v_case integer;
  v_household uuid := (select val from p6_fixture where key = 'household_id')::uuid;
  v_members uuid[] := array[
    'a1400000-0000-4000-8000-000000000001'::uuid,
    'a1400000-0000-4000-8000-000000000002'::uuid
  ];
  v_outsider uuid := 'a1400000-0000-4000-8000-000000000003'::uuid;
  v_actor uuid;
  v_other uuid;
  v_sender uuid;
  v_personal_enabled boolean[] := array[true, true];
  v_household_enabled boolean[] := array[true, true];
  v_actor_index integer;
  v_toggle uuid;
  v_occurred timestamptz;
  v_completion uuid;
  v_operation uuid;
  v_command jsonb;
  v_result jsonb;
  v_actual_code text;
  v_sqlstate text;
  v_errmessage text;
  v_outcome_id uuid;
  v_outcome_ok boolean;
  v_contrib_actor integer;
  v_contrib_other integer;
  v_grants integer;
  v_expected_code text;
begin
  for i in 1..100 loop
    v_case := i % 4; -- 0 beide aktiv, 1 personal aus, 2 household aus, 3 fremd
    v_actor_index := i % 2 + 1;
    v_actor := v_members[v_actor_index];
    v_other := v_members[3 - v_actor_index];
    v_completion := ('c1400000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    v_operation := ('c6400000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    v_occurred := date_trunc('milliseconds', clock_timestamp() + interval '5 seconds');

    -- Zustaende je Fall herstellen.
    if v_case = 0 and not v_personal_enabled[v_actor_index] then
      v_toggle := ('a6400000-0000-4000-8000-' || lpad(to_hex(i * 8 + 1), 12, '0'))::uuid;
      perform tests.authenticate_as(v_actor);
      perform public.apply_gamification_command(
        v_toggle, '{"kind":"personal_participation.enable"}'::jsonb
      );
      v_personal_enabled[v_actor_index] := true;
      perform tests.as_postgres();
    elsif v_case = 1 and v_personal_enabled[v_actor_index] then
      v_toggle := ('a6400000-0000-4000-8000-' || lpad(to_hex(i * 8 + 2), 12, '0'))::uuid;
      perform tests.authenticate_as(v_actor);
      perform public.apply_gamification_command(
        v_toggle, '{"kind":"personal_participation.disable"}'::jsonb
      );
      v_personal_enabled[v_actor_index] := false;
      perform tests.as_postgres();
    elsif v_case = 2 and v_household_enabled[v_actor_index] then
      v_toggle := ('a6400000-0000-4000-8000-' || lpad(to_hex(i * 8 + 3), 12, '0'))::uuid;
      perform tests.authenticate_as(v_actor);
      perform public.apply_gamification_command(
        v_toggle,
        jsonb_build_object(
          'kind', 'household_participation.disable', 'householdId', v_household::text
        )
      );
      v_household_enabled[v_actor_index] := false;
      perform tests.as_postgres();
    end if;

    v_sender := case when v_case = 3 then v_outsider else v_actor end;
    if v_case <> 3 then
      insert into public.gamification_household_evidence (
        id, household_id, actor_account_id, source_type, source_definition_version,
        source_completion_id, operation_id, action, occurred_at, domain_day,
        timezone_revision, payload
      ) values (
        gen_random_uuid(), v_household, v_sender, 'cooking_session_completed', 1,
        v_completion, v_operation, 'complete', v_occurred,
        (v_occurred at time zone 'UTC')::date, 1,
        jsonb_build_object('iteration', i)
      );
    end if;
    v_command := jsonb_build_object(
      'kind', 'source_outcome.complete',
      'scopeType', 'household',
      'scopeId', v_household::text,
      'sourceType', 'cooking_session_completed',
      'sourceCompletionId', v_completion::text,
      'occurredAt', v_occurred::text,
      'domainDay', ((v_occurred at time zone 'UTC')::date)::text,
      'timezoneRevision', 1,
      'payload', jsonb_build_object('iteration', i)
    );

    perform tests.authenticate_as(v_sender);
    begin
      v_result := public.apply_gamification_command(v_operation, v_command);
      v_actual_code := v_result ->> 'resultCode';
      v_errmessage := '';
    exception when others then
      get stacked diagnostics v_sqlstate = returned_sqlstate, v_errmessage = message_text;
      v_actual_code := v_sqlstate;
    end;
    perform tests.as_postgres();

    v_expected_code := case when v_case in (0, 1) then 'accepted' else '42501' end;

    select outcome.id into v_outcome_id
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = 'household'
      and outcome.scope_id = v_household
      and outcome.source_completion_id = v_completion;
    v_outcome_ok := (v_case in (0, 1)) = (v_outcome_id is not null);

    select count(*) into v_contrib_actor
    from public.gamification_personal_contributions as contribution
    where contribution.owner_account_id = v_actor
      and contribution.state = 'active'
      and contribution.outcome_id is not null
      and v_outcome_id is not null
      and contribution.outcome_id = v_outcome_id;
    select count(*) into v_contrib_other
    from public.gamification_personal_contributions as contribution
    where contribution.owner_account_id = v_other
      and v_outcome_id is not null
      and contribution.outcome_id = v_outcome_id;
    -- Household-Grants haengen ueber die Contribution am Outcome.
    select count(*) into v_grants
    from public.gamification_xp_grants as grant_row
    join public.gamification_personal_contributions as contribution
      on contribution.id = grant_row.contribution_id
    where grant_row.owner_account_id = v_actor
      and grant_row.state = 'active'
      and v_outcome_id is not null
      and contribution.outcome_id = v_outcome_id;

    insert into p6_results values (
      i, v_case, v_actor::text, v_expected_code,
      case when v_expected_code = '42501' then v_actual_code || ':' || v_errmessage
           else v_actual_code end,
      v_outcome_ok,
      (case when v_case = 0 then v_contrib_actor = 1 else v_contrib_actor = 0 end),
      v_contrib_other = 0,
      v_grants = case when v_case = 0 then 1 else 0 end
    );

    -- Household-Opt-out des Akteurs fuer die naechsten Iterationen aufheben.
    if v_case = 2 and not v_household_enabled[v_actor_index] then
      v_toggle := ('a6400000-0000-4000-8000-' || lpad(to_hex(i * 8 + 4), 12, '0'))::uuid;
      perform tests.authenticate_as(v_actor);
      perform public.apply_gamification_command(
        v_toggle,
        jsonb_build_object(
          'kind', 'household_participation.enable', 'householdId', v_household::text
        )
      );
      v_household_enabled[v_actor_index] := true;
      perform tests.as_postgres();
    end if;
  end loop;
end;
$$;

select is(
  (select count(*) from p6_results),
  100::bigint,
  '100 Household Outcomes wurden geliefert'
);
select is(
  (select count(*) from p6_results
   where case_index in (0, 1) and actual_code is distinct from 'accepted'),
  0::bigint,
  'Outcome nur bei aktiver Household-Participation des Akteurs'
);
select is(
  (select count(*) from p6_results where not outcome_ok),
  0::bigint,
  'Opt-out und fremde Accounts erzeugen kein Outcome'
);
select is(
  (select count(*) from p6_results where not contribution_actor_ok),
  0::bigint,
  'Contribution nur fuer den eigenen Akteur mit beiden aktiven Participations'
);
select is(
  (select count(*) from p6_results where not contribution_other_ok),
  0::bigint,
  'Niemals eine Contribution fuer das andere Mitglied'
);
select is(
  (select count(*) from p6_results where not grant_linkage_ok),
  0::bigint,
  'XP-Grants folgen denselben Participation-Grenzen wie Contributions'
);
select is(
  (select count(*) from p6_results
   where case_index = 2 and actual_code is distinct from '42501:gamification_participation_required'),
  0::bigint,
  'Household-Opt-out wird als participation_required abgelehnt'
);
select is(
  (select count(*) from p6_results
   where case_index = 3 and actual_code is distinct from '42501:gamification_membership_required'),
  0::bigint,
  'Fremde Accounts werden als membership_required abgelehnt'
);

select * from finish();
rollback;

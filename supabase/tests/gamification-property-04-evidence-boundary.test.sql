-- fam-gqde Task 11.5: Property 4 — Evidence und Participation begrenzen Projektionen.
-- 100 Fold-Iterationen mit gueltiger, ungueltiger und zeitlich ausserhalb
-- liegender Evidence plus gezielte Command-Beispiele. Erwartung: nur Evidence
-- innerhalb eines bestaetigten Participation-Intervalls erzeugt ein
-- bestaetigtes Outcome; Fehler hinterlassen kein Outcome und keinen
-- Source-Rollback (Evidence bleibt erhalten).
begin;
\ir helpers.sql
select plan(10);

select tests.create_user('a1200000-0000-4000-8000-000000000001', 'p4-account@fam.test');
select tests.create_user('a1200000-0000-4000-8000-000000000002', 'p4-outsider@fam.test');
select tests.authenticate_as('a1200000-0000-4000-8000-000000000001');
select public.create_household('P4 Household') as household_id \gset
select public.set_gamification_timezone(
  'account', 'a1200000-0000-4000-8000-000000000001'::uuid, 'UTC'
);
select public.set_gamification_timezone('household', :'household_id'::uuid, 'UTC');
-- Household-Participation bleibt durchgehend aktiv (Evidence-Grenzfaelle).
select (public.apply_gamification_command(
  'a2100000-0000-4000-8000-000000000001'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
) -> 'response' ->> 'effectiveAt')::timestamptz as hh_eff \gset
select tests.as_postgres();

create temp table p4_fixture (key text primary key, val text) on commit drop;
insert into p4_fixture values
  ('household_id', :'household_id'),
  ('hh_eff', (:'hh_eff'::timestamptz)::text),
  ('base', clock_timestamp()::text);
-- Die gezielten Beispiele lesen die Fixture-Werte als Rolle authenticated.
grant select on p4_fixture to public;

create temp table p4_results (
  iteration integer primary key,
  case_index integer not null,
  expected text not null,
  actual text not null,
  outcome_ok boolean not null,
  evidence_ok boolean not null
) on commit drop;

do $$
declare
  i integer;
  v_case integer;
  v_actor uuid := 'a1200000-0000-4000-8000-000000000001';
  v_household uuid := (select val from p4_fixture where key = 'household_id')::uuid;
  v_hh_eff timestamptz := (select val from p4_fixture where key = 'hh_eff')::timestamptz;
  v_base timestamptz := (select val from p4_fixture where key = 'base')::timestamptz;
  v_personal_enabled boolean := false;
  v_transition jsonb;
  v_eff timestamptz;
  v_occurred timestamptz;
  v_completion uuid;
  v_operation uuid;
  v_toggle uuid;
  v_command jsonb;
  v_result jsonb;
  v_actual text;
  v_expected text;
  v_sqlstate text;
  v_outcome_exists boolean;
  v_evidence_exists boolean;
  v_outcome_ok boolean;
  v_evidence_ok boolean;
  v_insert_evidence boolean;
begin
  for i in 1..100 loop
    v_case := i % 5; -- 0 valid, 1 vor Intervall, 2 nach Intervallende, 3 fehlend, 4 mismatch
    v_completion := ('c1200000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    v_operation := ('c6200000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    v_insert_evidence := v_case <> 3;

    if v_case in (0, 1, 2) then
      -- Account-Scope: Participation-Zustand je Fall herstellen.
      if v_case = 0 and not v_personal_enabled then
        v_toggle := ('a6200000-0000-4000-8000-' || lpad(to_hex(i * 4 + 1), 12, '0'))::uuid;
        perform tests.authenticate_as(v_actor);
        v_transition := public.apply_gamification_command(
          v_toggle, '{"kind":"personal_participation.enable"}'::jsonb
        );
        v_personal_enabled := true;
        perform tests.as_postgres();
      elsif v_case in (1, 2) and v_personal_enabled then
        v_toggle := ('a6200000-0000-4000-8000-' || lpad(to_hex(i * 4 + 2), 12, '0'))::uuid;
        perform tests.authenticate_as(v_actor);
        v_transition := public.apply_gamification_command(
          v_toggle, '{"kind":"personal_participation.disable"}'::jsonb
        );
        v_eff := (v_transition -> 'response' ->> 'effectiveAt')::timestamptz;
        v_personal_enabled := false;
        perform tests.as_postgres();
      end if;
      if v_case = 2 and not v_personal_enabled then
        -- Intervall oeffnen und sofort wieder schliessen: occurred liegt
        -- hinter dem bestaetigten Ende.
        v_toggle := ('a6200000-0000-4000-8000-' || lpad(to_hex(i * 4 + 3), 12, '0'))::uuid;
        perform tests.authenticate_as(v_actor);
        v_transition := public.apply_gamification_command(
          v_toggle, '{"kind":"personal_participation.enable"}'::jsonb
        );
        v_toggle := ('a6200000-0000-4000-8000-' || lpad(to_hex(i * 4 + 4), 12, '0'))::uuid;
        v_transition := public.apply_gamification_command(
          v_toggle, '{"kind":"personal_participation.disable"}'::jsonb
        );
        v_eff := (v_transition -> 'response' ->> 'effectiveAt')::timestamptz;
        perform tests.as_postgres();
      end if;

      v_occurred := case
        when v_case = 1 then date_trunc('milliseconds', v_base + make_interval(secs => i))
        when v_case = 0 then date_trunc('milliseconds', clock_timestamp() + make_interval(secs => 5))
        else date_trunc('milliseconds', v_eff + make_interval(secs => 5))
      end;

      insert into public.gamification_private_evidence (
        id, owner_account_id, source_type, source_definition_version,
        source_completion_id, operation_id, action, occurred_at, domain_day, payload
      ) values (
        gen_random_uuid(), v_actor, 'private_meal_log_saved', 1,
        v_completion, v_operation, 'complete', v_occurred,
        (v_occurred at time zone 'UTC')::date,
        jsonb_build_object('iteration', i)
      );
      v_command := jsonb_build_object(
        'kind', 'source_outcome.complete',
        'scopeType', 'account',
        'scopeId', v_actor::text,
        'sourceType', 'private_meal_log_saved',
        'sourceCompletionId', v_completion::text,
        'occurredAt', v_occurred::text,
        'domainDay', ((v_occurred at time zone 'UTC')::date)::text,
        'timezoneRevision', 1,
        'payload', jsonb_build_object('iteration', i)
      );
    else
      -- Household-Scope: Intervall offen, Evidence fehlt oder widerspricht.
      v_occurred := date_trunc('milliseconds', v_hh_eff + make_interval(secs => 30 + i));
      if v_case = 4 then
        insert into public.gamification_household_evidence (
          id, household_id, actor_account_id, source_type, source_definition_version,
          source_completion_id, operation_id, action, occurred_at, domain_day,
          timezone_revision, payload
        ) values (
          gen_random_uuid(), v_household, v_actor, 'cooking_session_completed', 1,
          v_completion, v_operation, 'complete', v_occurred,
          (v_occurred at time zone 'UTC')::date, 1,
          jsonb_build_object('iteration', i, 'variant', 'evidence')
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
    end if;

    v_expected := case
      when v_case = 0 then 'accepted'
      when v_case in (1, 2) then '42501'
      else '22023'
    end;

    perform tests.authenticate_as(v_actor);
    begin
      v_result := public.apply_gamification_command(v_operation, v_command);
      v_actual := 'code:' || (v_result ->> 'resultCode');
    exception when others then
      get stacked diagnostics v_sqlstate = returned_sqlstate;
      v_actual := 'sqlstate:' || v_sqlstate;
    end;
    perform tests.as_postgres();

    if v_case = 0 then
      v_actual := case when v_actual = 'code:accepted' then 'accepted' else v_actual end;
    else
      v_actual := case when v_actual = 'sqlstate:' || v_expected then v_expected else v_actual end;
    end if;

    select exists (
      select 1 from public.gamification_source_outcomes as outcome
      where outcome.scope_type = case when v_case in (0, 1, 2) then 'account' else 'household' end
        and outcome.scope_id = case when v_case in (0, 1, 2) then v_actor else v_household end
        and outcome.source_completion_id = v_completion
    ) into v_outcome_exists;
    v_outcome_ok := (v_case = 0) = v_outcome_exists;

    v_evidence_exists := false;
    if v_insert_evidence then
      if v_case in (0, 1, 2) then
        select exists (
          select 1 from public.gamification_private_evidence as evidence
          where evidence.owner_account_id = v_actor and evidence.operation_id = v_operation
        ) into v_evidence_exists;
      else
        select exists (
          select 1 from public.gamification_household_evidence as evidence
          where evidence.household_id = v_household and evidence.operation_id = v_operation
        ) into v_evidence_exists;
      end if;
    end if;
    -- Kein Source-Rollback: eingefuegte Evidence ueberlebt jeden Fehler.
    v_evidence_ok := v_evidence_exists = v_insert_evidence;

    insert into p4_results values (i, v_case, v_expected, v_actual, v_outcome_ok, v_evidence_ok);
  end loop;
end;
$$;

select is(
  (select count(*) from p4_results),
  100::bigint,
  '100 Fold-Iterationen wurden geliefert'
);
select is(
  (select count(*) from p4_results where actual is distinct from expected),
  0::bigint,
  'Nur Evidence im bestaetigten Intervall erzeugt ein bestaetigtes Outcome'
);
select is(
  (select count(*) from p4_results where not outcome_ok),
  0::bigint,
  'Abgelehnte Evidence hinterlaesst kein Outcome'
);
select is(
  (select count(*) from p4_results where not evidence_ok),
  0::bigint,
  'Gamification-Fehler verursachen keinen Source-Rollback (Evidence bleibt)'
);
select is(
  (select count(*) from public.gamification_command_results as results
   where results.actor_account_id = 'a1200000-0000-4000-8000-000000000001'::uuid
     and results.command_kind like 'source_outcome.%'),
  20::bigint,
  'Nur bestaetigte Evidence landet im Command-Ledger'
);
select is(
  (select count(*) from public.gamification_source_outcomes as outcome
   where outcome.scope_type = 'account'
     and outcome.scope_id = 'a1200000-0000-4000-8000-000000000001'::uuid),
  20::bigint,
  'Genau die gueltigen Iterationen erzeugen je ein aktives Outcome'
);

-- Gezielte Command-Beispiele: Scope-Konflikte und falsche Membership.
select tests.authenticate_as('a1200000-0000-4000-8000-000000000001');
select throws_ok(
  $$ select public.apply_gamification_command(
    'a7200000-0000-4000-8000-000000000001'::uuid,
    '{"kind":"source_outcome.complete","scopeType":"account","scopeId":"a1200000-0000-4000-8000-000000000001","sourceType":"cooking_session_completed","sourceCompletionId":"c8200000-0000-4000-8000-000000000001","occurredAt":"2026-11-27T12:00:00Z","domainDay":"2026-11-27","timezoneRevision":1,"payload":{}}'::jsonb
  ) $$,
  '22023',
  'invalid_payload: Source Scope passt nicht zum Source Type',
  'Household Source mit Account Scope wird an der Boundary abgelehnt'
);
select throws_ok(
  $$ select public.apply_gamification_command(
    'a7200000-0000-4000-8000-000000000002'::uuid,
    format(
      '{"kind":"source_outcome.complete","scopeType":"household","scopeId":"%s","sourceType":"private_meal_log_saved","sourceCompletionId":"c8200000-0000-4000-8000-000000000002","occurredAt":"2026-11-27T12:00:00Z","domainDay":"2026-11-27","timezoneRevision":1,"payload":{}}',
      (select val from p4_fixture where key = 'household_id')
    )::jsonb
  ) $$,
  '22023',
  'invalid_payload: Source Scope passt nicht zum Source Type',
  'Account Source mit Household Scope wird an der Boundary abgelehnt'
);
select tests.authenticate_as('a1200000-0000-4000-8000-000000000002');
select throws_ok(
  $$ select public.apply_gamification_command(
    'a7200000-0000-4000-8000-000000000003'::uuid,
    format(
      '{"kind":"source_outcome.complete","scopeType":"household","scopeId":"%s","sourceType":"cooking_session_completed","sourceCompletionId":"c8200000-0000-4000-8000-000000000003","occurredAt":"2026-11-27T12:00:00Z","domainDay":"2026-11-27","timezoneRevision":1,"payload":{}}',
      (select val from p4_fixture where key = 'household_id')
    )::jsonb
  ) $$,
  '42501',
  'gamification_membership_required',
  'Nicht-Mitglied scheitert vor jeder Evidence-Pruefung'
);
select throws_ok(
  $$ select public.apply_gamification_command(
    'a7200000-0000-4000-8000-000000000004'::uuid,
    '{"kind":"source_outcome.complete","scopeType":"account","scopeId":"a1200000-0000-4000-8000-000000000001","sourceType":"private_meal_log_saved","sourceCompletionId":"c8200000-0000-4000-8000-000000000004","occurredAt":"2026-11-27T12:00:00Z","domainDay":"2026-11-27","timezoneRevision":1,"payload":{}}'::jsonb
  ) $$,
  '42501',
  'gamification_scope_forbidden',
  'Fremder Account Scope ist fuer den Aufrufer gesperrt'
);
select tests.as_postgres();

select * from finish();
rollback;

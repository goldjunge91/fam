-- fam-gqde Task 16.3: Property 14 — Legacy Migration bleibt einmalig und privat.
-- 100 gueltige, ungueltige und abgelaufene Legacy-Snapshots in fuenf
-- Fallklassen: Anker-Import, Restart, Validierungsfehler mit spaeterer
-- gueltiger Entscheidung, abgelaufener Anker, idempotente Wiederholung.
-- Erwartung: die Entscheidung ist einmalig und idempotent, erzeugt keine
-- historischen Source Outcomes und der Continuity Anchor zaehlt nur bei
-- aktuellem letzten Datum.
begin;
\ir helpers.sql
select plan(8);

create temp table p14_results (
  iteration integer primary key,
  case_index integer not null,
  expected_code text not null,
  actual_code text not null,
  decision_ok boolean,
  outcome_free boolean,
  anchor_ok boolean,
  detail_ok boolean
) on commit drop;

do $$
declare
  i integer;
  v_case integer;
  v_actor uuid;
  v_count integer;
  v_best integer;
  v_last date;
  v_op uuid;
  v_command jsonb;
  v_result jsonb;
  v_retry jsonb;
  v_actual text;
  v_sqlstate text;
  v_errmessage text;
  v_decision text;
  v_rows integer;
  v_outcomes integer;
  v_current integer;
  v_best_actual integer;
  v_second text;
  v_sub integer;
begin
  for i in 1..100 loop
    v_case := i % 5;
    v_actor := ('a2400000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    perform tests.create_user(v_actor, 'p14-account-' || i || '@fam.test');
    insert into public.gamification_account_timezone_versions (
      owner_account_id, timezone_name, effective_at, timezone_revision
    ) values (v_actor, 'UTC', clock_timestamp() - interval '40 days', 1);
    insert into public.gamification_personal_participation (
      owner_account_id, state, participation_revision, effective_at
    ) values (v_actor, 'enabled', 1, clock_timestamp() - interval '40 days');
    insert into public.gamification_personal_intervals (
      owner_account_id, start_revision, started_at, timezone_revision
    ) values (v_actor, 1, clock_timestamp() - interval '40 days', 1);

    v_count := 1 + i % 50;
    v_best := v_count + i % 10;
    v_op := ('a6400000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;

    if v_case = 0 then
      -- Anker-Import: letztes Datum gestern, Anker aktiv.
      v_command := jsonb_build_object(
        'kind', 'legacy.import',
        'payload', jsonb_build_object(
          'count', v_count, 'best', v_best, 'lastDate', (current_date - 1)::text
        )
      );
      perform tests.authenticate_as(v_actor);
      v_result := public.apply_gamification_command(v_op, v_command);
      v_actual := v_result ->> 'resultCode';
      perform tests.as_postgres();
      select migration.decision into v_decision
      from public.gamification_legacy_migrations as migration
      where migration.owner_account_id = v_actor;
      select count(*) into v_outcomes
      from public.gamification_source_outcomes as outcome
      where outcome.scope_type = 'account' and outcome.scope_id = v_actor;
      select streak.current_streak, streak.best_streak
        into v_current, v_best_actual
      from public.gamification_personal_streaks as streak
      where streak.owner_account_id = v_actor;
      insert into p14_results values (
        i, v_case, 'accepted', v_actual,
        v_decision = 'import', v_outcomes = 0,
        v_current = v_count and v_best_actual = v_best,
        true
      );
    elsif v_case = 1 then
      -- Restart: Entscheidung ohne Werte; zweite Entscheidung scheitert.
      perform tests.authenticate_as(v_actor);
      v_result := public.apply_gamification_command(
        v_op, '{"kind":"legacy.restart"}'::jsonb
      );
      v_actual := v_result ->> 'resultCode';
      begin
        perform public.apply_gamification_command(
          ('a6410000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid,
          '{"kind":"legacy.restart"}'::jsonb
        );
        v_second := 'no-error';
      exception when others then
        get stacked diagnostics v_sqlstate = returned_sqlstate, v_errmessage = message_text;
        v_second := v_sqlstate || ':' || v_errmessage;
      end;
      perform tests.as_postgres();
      select migration.decision into v_decision
      from public.gamification_legacy_migrations as migration
      where migration.owner_account_id = v_actor;
      select count(*) into v_outcomes
      from public.gamification_source_outcomes as outcome
      where outcome.scope_type = 'account' and outcome.scope_id = v_actor;
      insert into p14_results values (
        i, v_case, 'accepted', v_actual,
        v_decision = 'restart', v_outcomes = 0, true,
        v_second = '22023:gamification_legacy_decision_exists'
      );
    elsif v_case = 2 then
      -- Validierungsfehler verbrauchen die Entscheidung nicht.
      v_sub := i % 3;
      v_command := case
        when v_sub = 0 then jsonb_build_object(
          'kind', 'legacy.import',
          'payload', jsonb_build_object('count', 5, 'best', 3, 'lastDate', (current_date - 1)::text)
        )
        when v_sub = 1 then jsonb_build_object(
          'kind', 'legacy.import',
          'payload', jsonb_build_object('count', 5, 'best', 5)
        )
        else jsonb_build_object(
          'kind', 'legacy.import',
          'payload', jsonb_build_object('count', 1, 'best', 1, 'lastDate', (current_date + 2)::text)
        )
      end;
      perform tests.authenticate_as(v_actor);
      begin
        perform public.apply_gamification_command(v_op, v_command);
        v_actual := 'no-error';
      exception when others then
        get stacked diagnostics v_sqlstate = returned_sqlstate, v_errmessage = message_text;
        v_actual := v_sqlstate || ':' || v_errmessage;
      end;
      -- Danach: gueltige Entscheidung moeglich.
      v_result := public.apply_gamification_command(
        ('a6420000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid,
        jsonb_build_object(
          'kind', 'legacy.import',
          'payload', jsonb_build_object('count', v_count, 'best', v_best, 'lastDate', (current_date - 1)::text)
        )
      );
      perform tests.as_postgres();
      select migration.decision into v_decision
      from public.gamification_legacy_migrations as migration
      where migration.owner_account_id = v_actor;
      insert into p14_results values (
        i, v_case,
        case when v_sub = 2 then '22023:gamification_legacy_future_date'
             else '22023:gamification_legacy_inconsistent' end,
        v_actual,
        v_decision = 'import',
        true, true,
        (v_result ->> 'resultCode') = 'accepted'
      );
    elsif v_case = 3 then
      -- Ablauf: Ankerdatum aelter als gestern, kein Anker.
      v_command := jsonb_build_object(
        'kind', 'legacy.import',
        'payload', jsonb_build_object(
          'count', v_count, 'best', v_best, 'lastDate', (current_date - 5)::text
        )
      );
      perform tests.authenticate_as(v_actor);
      v_result := public.apply_gamification_command(v_op, v_command);
      v_actual := v_result ->> 'resultCode';
      perform tests.as_postgres();
      select migration.decision into v_decision
      from public.gamification_legacy_migrations as migration
      where migration.owner_account_id = v_actor;
      select streak.current_streak, streak.best_streak
        into v_current, v_best_actual
      from public.gamification_personal_streaks as streak
      where streak.owner_account_id = v_actor;
      insert into p14_results values (
        i, v_case, 'accepted', v_actual,
        v_decision = 'import', true,
        coalesce(v_current, 0) = 0 and coalesce(v_best_actual, 0) = 0,
        true
      );
    else
      -- Idempotenz: Ledger-Retry identisch, neue Operation scheitert einmalig.
      v_command := jsonb_build_object(
        'kind', 'legacy.import',
        'payload', jsonb_build_object(
          'count', v_count, 'best', v_best, 'lastDate', (current_date - 1)::text
        )
      );
      perform tests.authenticate_as(v_actor);
      v_result := public.apply_gamification_command(v_op, v_command);
      v_retry := public.apply_gamification_command(v_op, v_command);
      begin
        perform public.apply_gamification_command(
          ('a6430000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid,
          v_command
        );
        v_second := 'no-error';
      exception when others then
        get stacked diagnostics v_sqlstate = returned_sqlstate, v_errmessage = message_text;
        v_second := v_sqlstate || ':' || v_errmessage;
      end;
      perform tests.as_postgres();
      select count(*) into v_rows
      from public.gamification_legacy_migrations as migration
      where migration.owner_account_id = v_actor;
      insert into p14_results values (
        i, v_case, 'accepted', v_result ->> 'resultCode',
        v_rows = 1, true, true,
        (v_retry ->> 'resultCode') = 'accepted'
          and (v_retry -> 'response') = (v_result -> 'response')
          and v_second = '22023:gamification_legacy_decision_exists'
      );
    end if;
  end loop;
end;
$$;

select is(
  (select count(*) from p14_results),
  100::bigint,
  '100 Legacy-Snapshots wurden geliefert'
);
select is(
  (select count(*) from p14_results where actual_code is distinct from expected_code),
  0::bigint,
  'Gueltige Snapshots werden angenommen, ungueltige abgelehnt'
);
select is(
  (select count(*) from p14_results where decision_ok is not true),
  0::bigint,
  'Genau eine Entscheidung je Account mit den importierten Werten'
);
select is(
  (select count(*) from p14_results where outcome_free is not true),
  0::bigint,
  'Keine historischen Source Outcomes durch die Migration'
);
select is(
  (select count(*) from p14_results where anchor_ok is not true),
  0::bigint,
  'Continuity Anchor nur bei aktuellem Datum; Ablauf ohne Uebertrag'
);
select is(
  (select count(*) from p14_results where detail_ok is not true),
  0::bigint,
  'Idempotente Entscheidungen: Retry liefert denselben Stand, neue Operation scheitert'
);
select is(
  (select count(*) from public.gamification_legacy_migrations as migration
   where migration.decision = 'import'
     and (migration.legacy_count is null
          or migration.legacy_best is null
          or migration.legacy_count > migration.legacy_best)),
  0::bigint,
  'Importierte Snapshots sind immer konsistent (count <= best)'
);
select is(
  (select count(*) from public.gamification_legacy_migrations as migration
   where migration.decision = 'restart'
     and (migration.legacy_count is not null
          or migration.legacy_best is not null
          or migration.legacy_last_date is not null)),
  0::bigint,
  'Restart-Entscheidungen tragen keine Snapshot-Werte'
);

select * from finish();
rollback;

-- fam-gqde Task 17.3: Property 17 — Lifecycle-Aktionen respektieren Eigentuemer.
-- 100 Kombinationen aus Reset, Reset-Wiederholung, Account-Loeschung,
-- Household-Loeschung und Membership loss. Erwartung: private und
-- Household-owned Daten folgen ihren eigenen Retention-Regeln; Frozen
-- Snapshots bleiben unveraendert; append-only Historie bleibt erhalten.
begin;
\ir helpers.sql
select plan(8);

create or replace function tests.p17_emit(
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

create temp table p17_results (
  iteration integer primary key,
  case_index integer not null,
  personal_clear_ok boolean,
  household_retention_ok boolean,
  deletion_ok boolean,
  frozen_ok boolean,
  authz_ok boolean,
  history_ok boolean
) on commit drop;

do $$
declare
  i integer;
  v_case integer;
  v_a uuid;
  v_b uuid;
  v_household uuid;
  v_other_household uuid;
  v_instance uuid;
  v_b_instance uuid;
  v_result jsonb;
  v_sqlstate text;
  v_errmessage text;
  v_reset_rev bigint;
  v_count integer;
  v_personal_left integer;
  v_household_outcomes integer;
  v_weeks integer;
  v_results integer;
  v_frozen_state text;
  v_frozen_progress integer;
  v_frozen_at timestamptz;
  v_b_streak integer;
  v_other_outcomes integer;
  v_legacy_snapshot text;
  v_nonmember text;
  v_week_count integer;
  v_week_count_after integer;
begin
  for i in 1..100 loop
    v_case := i % 5;
    v_a := ('a2500000-0000-4000-8000-' || lpad(to_hex(i * 2), 12, '0'))::uuid;
    v_b := ('a2500000-0000-4000-8000-' || lpad(to_hex(i * 2 + 1), 12, '0'))::uuid;
    perform tests.create_user(v_a, 'p17-a-' || i || '@fam.test');
    perform tests.create_user(v_b, 'p17-b-' || i || '@fam.test');

    -- Household: Fall 2 loescht einen reinen Member (B besitzt), sonst A.
    perform tests.authenticate_as(case when v_case = 2 then v_b else v_a end);
    select public.create_household('P17 Household ' || i) into v_household;
    perform tests.as_postgres();
    if v_case = 2 then
      insert into public.household_members (household_id, user_id, role)
      values (v_household, v_a, 'member');
    else
      insert into public.household_members (household_id, user_id, role)
      values (v_household, v_b, 'member');
    end if;
    insert into public.gamification_household_timezone_versions (
      household_id, timezone_name, effective_at, timezone_revision
    ) values (v_household, 'UTC', clock_timestamp() - interval '40 days', 1);
    insert into public.gamification_household_participation (
      owner_account_id, household_id, state, participation_revision, effective_at
    )
    select account.account_id, v_household, 'enabled', 1,
           clock_timestamp() - interval '40 days'
    from (values (v_a), (v_b)) as account(account_id);
    insert into public.gamification_household_intervals (
      owner_account_id, household_id, start_revision, started_at, timezone_revision
    )
    select account.account_id, v_household, 1,
           clock_timestamp() - interval '40 days', 1
    from (values (v_a), (v_b)) as account(account_id);
    insert into public.gamification_account_timezone_versions (
      owner_account_id, timezone_name, effective_at, timezone_revision
    )
    select account.account_id, 'UTC', clock_timestamp() - interval '40 days', 1
    from (values (v_a), (v_b)) as account(account_id);
    insert into public.gamification_personal_participation (
      owner_account_id, state, participation_revision, effective_at
    )
    select account.account_id, 'enabled', 1, clock_timestamp() - interval '40 days'
    from (values (v_a), (v_b)) as account(account_id);
    insert into public.gamification_personal_intervals (
      owner_account_id, start_revision, started_at, timezone_revision
    )
    select account.account_id, 1, clock_timestamp() - interval '40 days', 1
    from (values (v_a), (v_b)) as account(account_id);

    -- Zustand: private Meal (A), Cooking-Contribution (A), Legacy (Fall 0/1),
    -- private Challenge (A), Frozen Snapshot (B, Fall 3).
    perform tests.p17_emit(v_a, v_household, 'private_meal_log_saved',
      ('c2500000-0000-4000-8000-' || lpad(to_hex(i * 16 + 1), 12, '0'))::uuid,
      ('c6500000-0000-4000-8000-' || lpad(to_hex(i * 16 + 1), 12, '0'))::uuid,
      'complete', (current_date - 3 + interval '12 hours')::timestamptz);
    perform tests.p17_emit(v_a, v_household, 'cooking_session_completed',
      ('c2500000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid,
      ('c6500000-0000-4000-8000-' || lpad(to_hex(i * 16 + 2), 12, '0'))::uuid,
      'complete', (current_date - 2 + interval '12 hours')::timestamptz);

    if v_case in (0, 1) then
      perform tests.authenticate_as(v_a);
      perform public.apply_gamification_command(
        ('a6500000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid,
        jsonb_build_object(
          'kind', 'legacy.import',
          'payload', jsonb_build_object('count', 4, 'best', 6, 'lastDate', (current_date - 1)::text)
        )
      );
      perform tests.as_postgres();
    end if;

    insert into public.gamification_private_challenge_definitions (
      definition_id, definition_version, allowed_source_types, target, unit
    ) values (
      'p17-def-' || i, 1, array['private_meal_log_saved'], 1, 'active_meal_logs'
    );
    insert into public.gamification_private_challenge_instances (
      owner_account_id, definition_id, definition_version, allowed_source_types,
      target, unit, start_at, end_at, timezone_name, state, progress
    ) values (
      v_a, 'p17-def-' || i, 1, array['private_meal_log_saved'], 1,
      'active_meal_logs', current_date - 10, current_date + 10, 'UTC', 'active', 0
    )
    returning id into v_instance;

    if v_case = 3 then
      insert into public.gamification_private_challenge_instances (
        owner_account_id, definition_id, definition_version, allowed_source_types,
        target, unit, start_at, end_at, timezone_name, state, progress, frozen_at
      ) values (
        v_b, 'p17-def-' || i, 1, array['private_meal_log_saved'], 1,
        'active_meal_logs', current_date - 30, current_date - 20, 'UTC',
        'completed', 1, (current_date - 20)::timestamptz
      )
      returning id into v_b_instance;
      -- B hat eigenen persoenlichen Fortschritt (Streak-Daten).
      perform tests.p17_emit(v_b, v_household, 'private_meal_log_saved',
        ('c2500000-0000-4000-8000-' || lpad(to_hex(i * 16 + 3), 12, '0'))::uuid,
        ('c6500000-0000-4000-8000-' || lpad(to_hex(i * 16 + 3), 12, '0'))::uuid,
        'complete', (current_date - 1 + interval '12 hours')::timestamptz);
    end if;

    if v_case = 0 then
      -- Reset: privater Fortschritt weg, Household-Daten und Historie bleiben.
      perform tests.authenticate_as(v_a);
      v_result := public.apply_gamification_command(
        ('a6510000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid,
        '{"kind":"personal_progress.reset"}'::jsonb
      );
      perform tests.as_postgres();
      select (
        (select count(*) from public.gamification_xp_grants g where g.owner_account_id = v_a)
        + (select count(*) from public.gamification_personal_contributions c where c.owner_account_id = v_a)
        + (select count(*) from public.gamification_achievement_states s where s.owner_account_id = v_a)
        + (select count(*) from public.gamification_personal_active_days d where d.owner_account_id = v_a)
        + (select count(*) from public.gamification_private_challenge_instances c where c.owner_account_id = v_a)
        + (select count(*) from public.gamification_private_evidence e where e.owner_account_id = v_a)
        + (select count(*) from public.gamification_source_outcomes o
           where o.scope_type = 'account' and o.scope_id = v_a)
      ) into v_personal_left;
      select count(*) into v_household_outcomes
      from public.gamification_source_outcomes as outcome
      where outcome.scope_type = 'household' and outcome.scope_id = v_household;
      select count(*) into v_results
      from public.gamification_command_results as results
      where results.actor_account_id = v_a;
      select coalesce(migration.legacy_count::text, 'null')
        into v_legacy_snapshot
      from public.gamification_legacy_migrations as migration
      where migration.owner_account_id = v_a;
      -- Der Tages-Fold schreibt den geleerten Stand deterministisch nach:
      -- genau eine Streak-Zeile mit current 0, keine aktiven Tage.
      select streak.current_streak into v_b_streak
      from public.gamification_personal_streaks as streak
      where streak.owner_account_id = v_a;
      insert into p17_results values (
        i, v_case,
        v_personal_left = 0 and coalesce(v_b_streak, 0) = 0,
        v_household_outcomes = 1,
        true, true, true,
        v_results = 4 and v_legacy_snapshot = 'null'
          and (v_result ->> 'resultCode') = 'accepted'
      );
    elsif v_case = 1 then
      -- Reset-Wiederholung: beide akzeptiert, Revision steigt, Stand geleert.
      perform tests.authenticate_as(v_a);
      perform public.apply_gamification_command(
        ('a6510000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid,
        '{"kind":"personal_progress.reset"}'::jsonb
      );
      v_result := public.apply_gamification_command(
        ('a6520000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid,
        '{"kind":"personal_progress.reset"}'::jsonb
      );
      v_reset_rev := (v_result -> 'response' ->> 'personalResetRevision')::bigint;
      perform tests.as_postgres();
      select (
        (select count(*) from public.gamification_xp_grants g where g.owner_account_id = v_a)
        + (select count(*) from public.gamification_source_outcomes o
           where o.scope_type = 'account' and o.scope_id = v_a)
      ) into v_personal_left;
      select count(*) into v_household_outcomes
      from public.gamification_source_outcomes as outcome
      where outcome.scope_type = 'household' and outcome.scope_id = v_household;
      insert into p17_results values (
        i, v_case,
        v_personal_left = 0,
        v_household_outcomes = 1,
        true, true, true,
        v_reset_rev = 2 and (v_result ->> 'resultCode') = 'accepted'
      );
    elsif v_case = 2 then
      -- Account-Loeschung (reines Mitglied): alle Account-Daten weg,
      -- Household-owned Outcomes und Aggregate bleiben bestehen.
      perform tests.authenticate_as(v_a);
      perform public.prepare_account_deletion();
      perform tests.as_postgres();
      select (
        (select count(*) from public.gamification_xp_grants g where g.owner_account_id = v_a)
        + (select count(*) from public.gamification_personal_contributions c where c.owner_account_id = v_a)
        + (select count(*) from public.gamification_source_outcomes o
           where o.scope_type = 'account' and o.scope_id = v_a)
        + (select count(*) from public.gamification_personal_participation p where p.owner_account_id = v_a)
        + (select count(*) from public.gamification_household_participation p where p.owner_account_id = v_a)
        + (select count(*) from public.gamification_command_results r where r.actor_account_id = v_a)
        + (select count(*) from public.gamification_account_timezone_versions t where t.owner_account_id = v_a)
      ) into v_personal_left;
      select count(*) into v_household_outcomes
      from public.gamification_source_outcomes as outcome
      where outcome.scope_type = 'household' and outcome.scope_id = v_household;
      select count(*) into v_weeks
      from public.gamification_household_progress_weeks as weeks
      where weeks.household_id = v_household;
      insert into p17_results values (
        i, v_case,
        v_personal_left = 0,
        v_household_outcomes = 1 and v_weeks >= 1,
        true, true, true, true
      );
    elsif v_case = 3 then
      -- Household-Loeschung durch Admin; Nicht-Admin wird abgelehnt.
      perform tests.authenticate_as(v_b);
      begin
        perform public.delete_household_with_gamification(v_household);
        v_nonmember := 'no-error';
      exception when others then
        get stacked diagnostics v_sqlstate = returned_sqlstate, v_errmessage = message_text;
        v_nonmember := v_sqlstate || ':' || v_errmessage;
      end;
      perform tests.authenticate_as(v_a);
      perform public.delete_household_with_gamification(v_household);
      perform tests.as_postgres();
      select (
        (select count(*) from public.gamification_source_outcomes o
           where o.scope_type = 'household' and o.scope_id = v_household)
        + (select count(*) from public.gamification_household_progress_weeks w where w.household_id = v_household)
        + (select count(*) from public.gamification_household_outcome_events e where e.household_id = v_household)
        + (select count(*) from public.gamification_household_evidence e where e.household_id = v_household)
        + (select count(*) from public.gamification_household_participation p where p.household_id = v_household)
        + (select count(*) from public.gamification_personal_contributions c where c.household_id = v_household)
      ) into v_count;
      select instance.state, instance.progress, instance.frozen_at
        into v_frozen_state, v_frozen_progress, v_frozen_at
      from public.gamification_private_challenge_instances as instance
      where instance.id = v_b_instance;
      select count(*) into v_b_streak
      from public.gamification_personal_active_days as days
      where days.owner_account_id = v_b;
      insert into p17_results values (
        i, v_case,
        v_b_streak >= 1,
        true,
        v_count = 0,
        v_frozen_state = 'completed' and v_frozen_progress = 1 and v_frozen_at is not null,
        v_nonmember = '42501:gamification_household_admin_required',
        true
      );
    else
      -- Membership loss: Household-Daten und Aggregate bleiben, neuer
      -- Beitrag scheitert, persoenliche Daten bleiben.
      delete from public.household_members as member
      where member.household_id = v_household and member.user_id = v_b;
      select coalesce(sum(weeks.cooking_session_count), 0) into v_week_count
      from public.gamification_household_progress_weeks as weeks
      where weeks.household_id = v_household;
      perform tests.authenticate_as(v_b);
      begin
        perform tests.p17_emit(v_b, v_household, 'cooking_session_completed',
          ('c2500000-0000-4000-8000-' || lpad(to_hex(i * 16 + 4), 12, '0'))::uuid,
          ('c6500000-0000-4000-8000-' || lpad(to_hex(i * 16 + 4), 12, '0'))::uuid,
          'complete', (current_date - 1 + interval '13 hours')::timestamptz);
        v_nonmember := 'no-error';
      exception when others then
        get stacked diagnostics v_sqlstate = returned_sqlstate, v_errmessage = message_text;
        v_nonmember := v_sqlstate || ':' || v_errmessage;
        perform tests.as_postgres();
      end;
      perform tests.as_postgres();
      select coalesce(sum(weeks.cooking_session_count), 0) into v_week_count_after
      from public.gamification_household_progress_weeks as weeks
      where weeks.household_id = v_household;
      select count(*) into v_household_outcomes
      from public.gamification_source_outcomes as outcome
      where outcome.scope_type = 'household' and outcome.scope_id = v_household;
      select count(*) into v_b_streak
      from public.gamification_personal_active_days as days
      where days.owner_account_id = v_a;
      insert into p17_results values (
        i, v_case,
        v_b_streak >= 1,
        v_household_outcomes = 1 and v_week_count_after = v_week_count,
        true, true,
        v_nonmember = '42501:gamification_membership_required',
        true
      );
    end if;
  end loop;
end;
$$;

select is(
  (select count(*) from p17_results),
  100::bigint,
  '100 Lifecycle-Kombinationen wurden geliefert'
);
select is(
  (select count(*) from p17_results where not personal_clear_ok),
  0::bigint,
  'Reset und Loeschung entfernen private Gamification-Daten vollstaendig'
);
select is(
  (select count(*) from p17_results where not household_retention_ok),
  0::bigint,
  'Household-owned Outcomes und Wochenaggregate bleiben erhalten'
);
select is(
  (select count(*) from p17_results where not deletion_ok),
  0::bigint,
  'Household-Loeschung entfernt alle Household-Gamification-Daten'
);
select is(
  (select count(*) from p17_results where not frozen_ok),
  0::bigint,
  'Frozen Snapshots bleiben unveraendert'
);
select is(
  (select count(*) from p17_results where not authz_ok),
  0::bigint,
  'Nur Admins loeschen Households; Ex-Mitglieder scheitern an membership_required'
);
select is(
  (select count(*) from p17_results where not history_ok),
  0::bigint,
  'Append-only Historie und Reset-Revisionen bleiben erhalten'
);
select is(
  (select count(*) from public.gamification_source_outcomes as outcome
   where outcome.scope_type = 'household'
     and outcome.state = 'active'
     and not exists (
       select 1 from public.households as household
       where household.id = outcome.scope_id
     )
     and exists (
       select 1 from public.gamification_personal_active_days as days
       where days.owner_account_id in (
         select ('a2500000-0000-4000-8000-' || lpad(to_hex(g.i * 2 + 1), 12, '0'))::uuid
         from generate_series(1, 100) as g(i)
       )
     )),
  0::bigint,
  'Geloeschte Households hinterlassen keine sichtbaren Household Outcomes'
);

select * from finish();
rollback;

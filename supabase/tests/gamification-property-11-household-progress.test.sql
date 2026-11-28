-- fam-gqde Task 15.5: Property 11 — Household Progress zeigt nur Wochenaggregate.
-- 100 Household-Outcome-Mengen mit mehreren Accounts und allen fuenf Source
-- Types, verteilt auf zwei Montag-Wochen. Erwartung: je Woche genau ein Count
-- je Source Type und ein distinct Active-Day-Count ohne Mitgliedzuordnung;
-- reversed zaehlt nicht, restored genau einmal.
\ir helpers.sql
begin;
select plan(8);

create or replace function tests.p11_emit(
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
  v_command jsonb;
begin
  perform tests.as_postgres();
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
  v_command := jsonb_build_object(
    'kind', 'source_outcome.' || p_action,
    'scopeType', 'household',
    'scopeId', p_household::text,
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

create temp table p11_results (
  iteration integer primary key,
  week_mismatches integer not null,
  reversal_ok boolean not null,
  restore_ok boolean not null
) on commit drop;

create temp table p11_oracle (
  iteration integer,
  week_start date,
  cooking bigint,
  shopping bigint,
  meal_plan bigint,
  inventory bigint,
  recipe bigint,
  active_days bigint
) on commit drop;

do $$
declare
  i integer;
  v_actor uuid;
  v_member uuid;
  v_household uuid;
  v_types text[] := array[
    'cooking_session_completed', 'shopping_run_completed', 'meal_plan_completed',
    'inventory_consumed', 'recipe_contributed'
  ];
  v_type_index integer;
  v_count integer;
  v_week date;
  v_day date;
  v_completion uuid;
  v_operation uuid;
  v_reversed_completion uuid;
  v_sender uuid;
  v_mismatches integer;
  v_reversal_ok boolean;
  v_restore_ok boolean;
  v_count_after_reverse integer;
  v_count_after_restore integer;
  v_count_before integer;
begin
  for i in 1..100 loop
    v_actor := ('a2200000-0000-4000-8000-' || lpad(to_hex(i * 2), 12, '0'))::uuid;
    v_member := ('a2200000-0000-4000-8000-' || lpad(to_hex(i * 2 + 1), 12, '0'))::uuid;
    perform tests.create_user(v_actor, 'p11-owner-' || i || '@fam.test');
    perform tests.create_user(v_member, 'p11-member-' || i || '@fam.test');
    perform tests.authenticate_as(v_actor);
    select public.create_household('P11 Household ' || i) into v_household;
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

    -- Fuenf Source Types mit variierenden Counts auf zwei Montag-Wochen.
    v_reversed_completion := null;
    for v_type_index in 1..5 loop
      v_count := (i + v_type_index) % 3;
      for v_c in 1..v_count loop
        -- Halbe Counts in der Vorwoche (Montag), halbe in der aktuellen Woche.
        v_week := case
          when v_c % 2 = 0
            then (current_date - (extract(isodow from current_date)::int - 1))::date
            else (current_date - (extract(isodow from current_date)::int - 1) - 7)::date
        end;
        v_day := v_week + ((i + v_type_index + v_c) % 5);
        v_sender := case when (i + v_c) % 2 = 0 then v_actor else v_member end;
        v_completion := ('c2200000-0000-4000-8000-' || lpad(to_hex(i * 64 + v_type_index * 8 + v_c), 12, '0'))::uuid;
        v_operation := ('c6200000-0000-4000-8000-' || lpad(to_hex(i * 64 + v_type_index * 8 + v_c), 12, '0'))::uuid;
        perform tests.p11_emit(
          v_sender, v_household, v_types[v_type_index], v_completion, v_operation,
          'complete', (v_day + interval '12 hours')::timestamptz
        );
        if v_type_index = 1 and v_c = 1 then
          v_reversed_completion := v_completion;
        end if;
      end loop;
    end loop;

    -- Reversal (und Restoration) der ersten Cooking-Quelle.
    v_reversal_ok := true;
    v_restore_ok := true;
    if v_reversed_completion is not null and i % 3 = 0 then
      v_day := (current_date - (extract(isodow from current_date)::int - 1) - 7)::date
        + ((i + 1 + 1) % 5);
      perform tests.p11_emit(
        v_actor, v_household, 'cooking_session_completed', v_reversed_completion,
        ('c6210000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid,
        'reverse', (v_day + interval '13 hours')::timestamptz
      );
      select weeks.cooking_session_count into v_count_after_reverse
      from public.gamification_household_progress_weeks as weeks
      where weeks.household_id = v_household
        and weeks.week_start = (current_date - (extract(isodow from current_date)::int - 1) - 7)::date;
      -- Erwartung: Oracle aus Source Outcomes (nur aktive).
      select count(*) filter (
        where outcome.source_type = 'cooking_session_completed' and outcome.state = 'active'
      ) into v_count_before
      from public.gamification_source_outcomes as outcome
      where outcome.scope_type = 'household'
        and outcome.scope_id = v_household
        and outcome.domain_day >= (current_date - (extract(isodow from current_date)::int - 1) - 7)::date
        and outcome.domain_day < (current_date - (extract(isodow from current_date)::int - 1) - 7)::date + 7;
      v_reversal_ok := coalesce(v_count_after_reverse, 0) = v_count_before;

      if i % 6 = 0 then
        perform tests.p11_emit(
          v_actor, v_household, 'cooking_session_completed', v_reversed_completion,
          ('c6220000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid,
          'restore', (v_day + interval '14 hours')::timestamptz
        );
        select weeks.cooking_session_count into v_count_after_restore
        from public.gamification_household_progress_weeks as weeks
        where weeks.household_id = v_household
          and weeks.week_start = (current_date - (extract(isodow from current_date)::int - 1) - 7)::date;
        select count(*) filter (
          where outcome.source_type = 'cooking_session_completed' and outcome.state = 'active'
        ) into v_count_before
        from public.gamification_source_outcomes as outcome
        where outcome.scope_type = 'household'
          and outcome.scope_id = v_household
          and outcome.domain_day >= (current_date - (extract(isodow from current_date)::int - 1) - 7)::date
          and outcome.domain_day < (current_date - (extract(isodow from current_date)::int - 1) - 7)::date + 7;
        v_restore_ok := coalesce(v_count_after_restore, 0) = v_count_before;
      end if;
    end if;

    -- Wochenvergleich: Oracle (Source Outcomes, nur aktive) gegen die
    -- Wochenprojektion (Wertvergleich plus Anti-Joins in beide Richtungen).
    delete from p11_oracle where iteration = i;
    insert into p11_oracle
    select i,
           (outcome.domain_day - (extract(isodow from outcome.domain_day)::int - 1))::date,
           count(*) filter (where outcome.source_type = 'cooking_session_completed' and outcome.state = 'active'),
           count(*) filter (where outcome.source_type = 'shopping_run_completed' and outcome.state = 'active'),
           count(*) filter (where outcome.source_type = 'meal_plan_completed' and outcome.state = 'active'),
           count(*) filter (where outcome.source_type = 'inventory_consumed' and outcome.state = 'active'),
           count(*) filter (where outcome.source_type = 'recipe_contributed' and outcome.state = 'active'),
           count(distinct outcome.domain_day) filter (where outcome.state = 'active')
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = 'household'
      and outcome.scope_id = v_household
    group by 2;

    select (
      (select count(*) from p11_oracle as o
       join public.gamification_household_progress_weeks as w
         on w.household_id = v_household and w.week_start = o.week_start
       where o.iteration = i
         and (o.cooking is distinct from w.cooking_session_count
           or o.shopping is distinct from w.shopping_run_count
           or o.meal_plan is distinct from w.meal_plan_count
           or o.inventory is distinct from w.inventory_consume_count
           or o.recipe is distinct from w.recipe_contribution_count
           or o.active_days is distinct from w.active_days))
      +
      (select count(*) from p11_oracle as o
       where o.iteration = i
         and not exists (
           select 1 from public.gamification_household_progress_weeks as w
           where w.household_id = v_household and w.week_start = o.week_start
         ))
      +
      (select count(*) from public.gamification_household_progress_weeks as w
       where w.household_id = v_household
         and (w.cooking_session_count <> 0 or w.shopping_run_count <> 0
           or w.meal_plan_count <> 0 or w.inventory_consume_count <> 0
           or w.recipe_contribution_count <> 0 or w.active_days <> 0)
         and not exists (
           select 1 from p11_oracle as o
           where o.iteration = i and o.week_start = w.week_start
         ))
    ) into v_mismatches;

    insert into p11_results values (i, v_mismatches, v_reversal_ok, v_restore_ok);

  end loop;
end;
$$;

select is(
  (select count(*) from p11_results),
  100::bigint,
  '100 Household-Outcome-Mengen wurden geliefert'
);
select is(
  (select coalesce(sum(week_mismatches), 0) from p11_results),
  0::bigint,
  'Fuenf Source-Type-Counts und Active Days je Woche stimmen mit dem Oracle ueberein'
);
select is(
  (select count(*) from p11_results where not reversal_ok),
  0::bigint,
  'Reversed Outcomes zaehlen nicht'
);
select is(
  (select count(*) from p11_results where not restore_ok),
  0::bigint,
  'Restored Outcomes zaehlen genau einmal'
);
select is(
  (select count(*)
   from information_schema.columns
   where table_schema = 'public'
     and table_name = 'gamification_household_progress_weeks'
     and column_name like any (array['%actor%', '%owner%', '%member%', '%account%', '%rank%'])),
  0::bigint,
  'Wochenaggregate tragen keine Account IDs, Raenge oder Mitgliedzuordnung'
);
select is(
  (select count(*)
   from public.gamification_household_progress_weeks as weeks
   where exists (
     select 1
     from information_schema.columns as cols
     where cols.table_schema = 'public'
       and cols.table_name = 'gamification_household_progress_weeks'
       and cols.column_name like any (array['%name%', '%title%', '%quantity%', '%xp%', '%streak%'])
   )),
  0::bigint,
  'Keine Namen, Titel, Mengen, XP oder Streaks in der Projektion'
);

-- Gezielte RLS-Beispiele: Teilnehmer mit enabled Participation liest,
-- Fremde lesen nichts.
select tests.create_user('a2200000-0000-4000-8000-00000000ff01', 'p11-rls-owner@fam.test');
select tests.create_user('a2200000-0000-4000-8000-00000000ff02', 'p11-rls-outsider@fam.test');
select tests.authenticate_as('a2200000-0000-4000-8000-00000000ff01');
select public.create_household('P11 RLS Household') as rls_household \gset
select public.set_gamification_timezone('household', :'rls_household'::uuid, 'UTC');
select public.apply_gamification_command(
  'a2200000-0000-4000-8000-00000000ff11'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'rls_household')
);
select tests.as_postgres();
insert into public.gamification_household_progress_weeks (
  household_id, week_start, cooking_session_count, active_days
) values (
  :'rls_household'::uuid,
  (current_date - (extract(isodow from current_date)::int - 1))::date,
  3,
  2
);
select tests.authenticate_as('a2200000-0000-4000-8000-00000000ff01');
select is(
  (select count(*) from public.gamification_household_progress_weeks
   where household_id = :'rls_household'::uuid),
  1::bigint,
  'Aktuelles Mitglied mit enabled Participation liest die Wochenaggregate'
);
select tests.authenticate_as('a2200000-0000-4000-8000-00000000ff02');
select is(
  (select count(*) from public.gamification_household_progress_weeks
   where household_id = :'rls_household'::uuid),
  0::bigint,
  'Fremde Accounts lesen keine Wochenaggregate'
);
select tests.as_postgres();

select * from finish();
rollback;

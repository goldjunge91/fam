-- fam-gqde Task 14.3: Property 13 — Protection bewahrt Folgen ohne Aktivitaet zu erzeugen.
-- 100 chronologische Account-Day-Sequenzen mit Missed Days, Monatsgrenzen und
-- Monatsbudget-Dopplungen. Erwartung (einfaches Spiegel-Oracle): Protection
-- nutzt Monatslimits (max. 2 je Monat) und max. zwei aufeinanderfolgende
-- Tage, erhoeht weder Current noch Best und praegt kein XP, keine aktiven
-- Tage und keinen Fortschritt.
\ir helpers.sql
begin;
select plan(8);

create temp table p13_results (
  iteration integer primary key,
  protected_expected integer not null,
  protected_actual integer,
  days_match boolean,
  current_expected integer not null,
  current_actual integer,
  best_expected integer not null,
  best_actual integer,
  xp_expected integer not null,
  xp_actual integer,
  overlap integer
) on commit drop;

do $$
declare
  i integer;
  v_actor uuid;
  v_pattern integer;
  v_w0 date;
  v_wend date;
  v_mb date;
  v_gap_dates date[];
  v_active_dates date[];
  v_day date;
  v_completion uuid;
  v_operation uuid;
  v_occurred timestamptz;
  v_command jsonb;
  -- Spiegel-Oracle (einfache Regel: Luecke <= 2 und Monatsbudget < 2).
  v_run integer;
  v_best integer;
  v_gap integer;
  v_month text;
  v_used integer;
  v_budget jsonb;
  v_protected date[];
  -- Ist-Werte.
  v_protected_actual date[];
  v_current integer;
  v_best_actual integer;
  v_xp integer;
  v_overlap integer;
begin
  for i in 1..100 loop
    v_actor := ('a1800000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    perform tests.create_user(v_actor, 'p13-account-' || i || '@fam.test');
    v_pattern := i % 5;
    v_mb := date_trunc('month', current_date)::date - 1;

    -- Fenster je Muster.
    if v_pattern = 0 then
      -- Monatsgrenze: Luecke von 2-4 Tagen ab mb.
      v_w0 := v_mb - 6;
      v_wend := least(v_mb + 5, current_date - 1);
      v_gap_dates := array(
        select d from generate_series(v_mb, v_mb + (2 + (i / 5) % 3 - 1), interval '1 day') as d
        where d::date <= v_wend
      );
    elsif v_pattern = 4 then
      -- Zwei 2-Tage-Luecken im selben Monat (Budget-Deckel).
      v_w0 := v_mb - 8;
      v_wend := least(v_mb + 1, current_date - 1);
      v_gap_dates := array[
        v_mb - 5, v_mb - 4, v_mb - 2, v_mb - 1
      ];
      v_gap_dates := array(select d from unnest(v_gap_dates) as d where d <= v_wend);
    else
      -- Einzelne Luecke der Laenge 1..3 im 14-Tage-Fenster.
      v_w0 := current_date - 14;
      v_wend := current_date - 1;
      v_gap_dates := array(
        select d from generate_series(
          v_w0 + 3 + (i % 7),
          v_w0 + 3 + (i % 7) + (v_pattern - 1),
          interval '1 day'
        ) as d
      );
    end if;

    v_active_dates := array(
      select d::date from generate_series(v_w0, v_wend, interval '1 day') as d
      where not (d::date = any(v_gap_dates))
    );

    -- Synthetische Historie: Zeitversion und Intervall ab Fensterbeginn.
    insert into public.gamification_account_timezone_versions (
      owner_account_id, timezone_name, effective_at, timezone_revision
    ) values (v_actor, 'UTC', (v_w0::text)::timestamptz - interval '1 hour', 1);
    insert into public.gamification_personal_participation (
      owner_account_id, state, participation_revision, effective_at
    ) values (v_actor, 'enabled', 1, (v_w0::text)::timestamptz);
    insert into public.gamification_personal_intervals (
      owner_account_id, start_revision, started_at, timezone_revision
    ) values (v_actor, 1, (v_w0::text)::timestamptz, 1);

    -- Spiegel-Oracle: der Fold laeuft bis heute; Tage hinter dem Fensterende
    -- sind Missed Days und muessen im Oracle mitlaufen.
    v_run := 0;
    v_best := 0;
    v_gap := 0;
    v_budget := '{}'::jsonb;
    v_protected := array[]::date[];
    for v_day in select d::date from generate_series(v_w0, current_date - 1, interval '1 day') as d loop
      if v_day = any(v_active_dates) then
        v_run := v_run + 1;
        v_gap := 0;
        v_best := greatest(v_best, v_run);
      else
        v_gap := v_gap + 1;
        v_month := to_char(v_day, 'YYYY-MM');
        v_used := coalesce((v_budget ->> v_month)::integer, 0);
        if v_run > 0 and v_gap <= 2 and v_used < 2 then
          v_protected := v_protected || v_day;
          v_budget := jsonb_set(v_budget, array[v_month], to_jsonb(v_used + 1), true);
        else
          v_run := 0;
          v_gap := 0;
        end if;
      end if;
    end loop;

    -- Aktive Tage als Outcomes liefern (jeder Command loest den Fold aus).
    for v_day in select d from unnest(v_active_dates) as d loop
      v_completion := ('c1800000-0000-4000-8000-' || lpad(to_hex(i * 4096 + (v_day - v_w0)), 12, '0'))::uuid;
      v_operation := ('c6800000-0000-4000-8000-' || lpad(to_hex(i * 4096 + (v_day - v_w0)), 12, '0'))::uuid;
      v_occurred := (v_day + interval '12 hours')::timestamptz;
      insert into public.gamification_private_evidence (
        id, owner_account_id, source_type, source_definition_version,
        source_completion_id, operation_id, action, occurred_at, domain_day, payload
      ) values (
        gen_random_uuid(), v_actor, 'private_meal_log_saved', 1,
        v_completion, v_operation, 'complete', v_occurred, v_day,
        jsonb_build_object('iteration', i)
      );
      v_command := jsonb_build_object(
        'kind', 'source_outcome.complete',
        'scopeType', 'account',
        'scopeId', v_actor::text,
        'sourceType', 'private_meal_log_saved',
        'sourceCompletionId', v_completion::text,
        'occurredAt', v_occurred::text,
        'domainDay', v_day::text,
        'timezoneRevision', 1,
        'payload', jsonb_build_object('iteration', i)
      );
      perform tests.authenticate_as(v_actor);
      perform public.apply_gamification_command(v_operation, v_command);
      perform tests.as_postgres();
    end loop;

    select coalesce(array_agg(protection_day.domain_day order by protection_day.domain_day), array[]::date[])
      into v_protected_actual
    from public.gamification_protection_days as protection_day
    where protection_day.owner_account_id = v_actor
      and protection_day.state = 'protected';
    select streak.current_streak, streak.best_streak
      into v_current, v_best_actual
    from public.gamification_personal_streaks as streak
    where streak.owner_account_id = v_actor;
    select coalesce(sum(grant_row.awarded_xp), 0)::integer into v_xp
    from public.gamification_xp_grants as grant_row
    where grant_row.owner_account_id = v_actor
      and grant_row.state = 'active';
    select count(*) into v_overlap
    from public.gamification_protection_days as protection_day
    join public.gamification_personal_active_days as active_day
      on active_day.owner_account_id = protection_day.owner_account_id
      and active_day.domain_day = protection_day.domain_day
      and active_day.state = 'active'
    where protection_day.owner_account_id = v_actor
      and protection_day.state = 'protected';

    insert into p13_results values (
      i, coalesce(array_length(v_protected, 1), 0),
      coalesce(array_length(v_protected_actual, 1), 0),
      v_protected = v_protected_actual,
      v_run, v_current, v_best, v_best_actual,
      10 * coalesce(array_length(v_active_dates, 1), 0), v_xp,
      v_overlap
    );
  end loop;
end;
$$;

select is(
  (select count(*) from p13_results),
  100::bigint,
  '100 chronologische Account-Day-Sequenzen wurden geliefert'
);
select is(
  (select count(*) from p13_results where protected_actual is distinct from protected_expected),
  0::bigint,
  'Protection nutzt Monatslimit und Folgelimit exakt'
);
select is(
  (select count(*) from p13_results where days_match is not true),
  0::bigint,
  'Protected Days sind genau die erwarteten Tage (Monatsgrenze inklusive)'
);
select is(
  (select count(*) from p13_results where current_actual is distinct from current_expected),
  0::bigint,
  'Protection erhoeht den Current Streak nicht'
);
select is(
  (select count(*) from p13_results where best_actual is distinct from best_expected),
  0::bigint,
  'Protection erhoeht den Best Streak nicht'
);
select is(
  (select count(*) from p13_results where xp_actual is distinct from xp_expected),
  0::bigint,
  'Protection praegt kein XP (und keinen Fortschritt)'
);
select is(
  (select coalesce(sum(overlap), 0) from p13_results),
  0::bigint,
  'Ein Protected Day erzeugt niemals einen aktiven Tag'
);
select is(
  (select count(*) from (
     select protection_day.owner_account_id, to_char(protection_day.domain_day, 'YYYY-MM') as month,
            count(*) as used
     from public.gamification_protection_days as protection_day
     where protection_day.state = 'protected'
     group by protection_day.owner_account_id, to_char(protection_day.domain_day, 'YYYY-MM')
     having count(*) > 2
   ) as violations),
  0::bigint,
  'Ablauf ohne Uebertrag: nie mehr als zwei Protected Days je Monat'
);

select * from finish();
rollback;

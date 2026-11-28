SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.fold_gamification_personal_streak (
  p_actor uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_tz text;
  v_today date;
  v_reset_boundary date;
  v_legacy record;
  v_legacy_anchor boolean := false;
  v_legacy_seeded boolean := false;
  v_interval record;
  v_start_day date;
  v_end_day date;
  v_day date;
  v_covered boolean;
  v_gap integer;
  v_run integer;
  v_current integer := 0;
  v_best integer := 0;
  v_active_days date[] := '{}';
  v_protected_days date[] := '{}';
  v_month_budget jsonb := '{}'::jsonb;
  v_month text;
  v_month_used integer;
begin
  -- Wirksame Account-Zeitzone (letzte Version); ohne Zeitzone keine Tage.
  select timezone_version.timezone_name into v_tz
  from public.gamification_account_timezone_versions as timezone_version
  where timezone_version.owner_account_id = p_actor
  order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
  limit 1;
  if v_tz is null then
    return;
  end if;
  v_today := (now() at time zone v_tz)::date;

  -- Reset-Grenze (Design 17.3): nur Evidence nach der Grenze zaehlt.
  select (participation.effective_at at time zone v_tz)::date into v_reset_boundary
  from public.gamification_personal_participation as participation
  where participation.owner_account_id = p_actor
    and participation.personal_reset_revision > 0;

  -- Legacy-Kontinuitaets-Anker (Requirements 14.28-14.33): nur ein
  -- bestaetigter Snapshot mit Anker auf den heutigen oder gestrigen Tag.
  select migration.legacy_count, migration.legacy_best, migration.legacy_last_date
    into v_legacy
  from public.gamification_legacy_migrations as migration
  where migration.owner_account_id = p_actor
    and migration.decision = 'import'
    and migration.legacy_count > 0
    and migration.legacy_last_date is not null
    and migration.legacy_last_date >= v_today - 1
    and (v_reset_boundary is null or migration.legacy_last_date >= v_reset_boundary);
  if found then
    v_legacy_anchor := true;
    v_best := v_legacy.legacy_best;
  end if;

  -- Jeder bestaetigte Intervall bildet einen eigenen Lauf: Opt-out beendet
  -- den Lauf ohne Protection-Verbrauch (Req. 14.25), Re-enable startet bei
  -- null (Req. 14.26) und Best bleibt ueber alle Laeufe erhalten.
  for v_interval in
    select personal_interval.started_at, personal_interval.ended_at
    from public.gamification_personal_intervals as personal_interval
    where personal_interval.owner_account_id = p_actor
    order by personal_interval.start_revision
  loop
    v_start_day := (v_interval.started_at at time zone v_tz)::date;
    v_end_day := least(
      coalesce((v_interval.ended_at at time zone v_tz)::date, v_today),
      v_today
    );
    v_run := 0;
    v_gap := 0;

    for v_day in
      select generate_series(v_start_day, v_end_day, interval '1 day')::date
    loop
      if v_reset_boundary is not null and v_day < v_reset_boundary then
        continue;
      end if;

      -- Ein aktiver Account-Tag: mindestens ein aktives eigenes Outcome,
      -- an den Intervallkanten mit Zeitkante statt Tageskante.
      select exists (
        select 1
        from public.gamification_source_outcomes as outcome
        where outcome.scope_type = 'account'
          and outcome.scope_id = p_actor
          and outcome.state = 'active'
          and outcome.domain_day = v_day
          and (v_day > v_start_day or outcome.occurred_at >= v_interval.started_at)
          and (
            v_interval.ended_at is null
            or v_day < v_end_day
            or outcome.occurred_at < v_interval.ended_at
          )
      ) or exists (
        select 1
        from public.gamification_personal_contributions as contribution
        join public.gamification_source_outcomes as outcome
          on outcome.id = contribution.outcome_id
        where contribution.owner_account_id = p_actor
          and contribution.state = 'active'
          and outcome.state = 'active'
          and outcome.domain_day = v_day
          and (v_day > v_start_day or outcome.occurred_at >= v_interval.started_at)
          and (
            v_interval.ended_at is null
            or v_day < v_end_day
            or outcome.occurred_at < v_interval.ended_at
          )
      ) into v_covered;

      -- Der Legacy-Ankertag bleibt ein aktiver Tag, wird aber nicht erneut
      -- gezaehlt oder geschuetzt (Req. 14.29-14.31).
      if v_legacy_anchor and v_day = v_legacy.legacy_last_date then
        if v_covered and not (v_day = any(v_active_days)) then
          v_active_days := v_active_days || v_day;
        end if;
        if not v_legacy_seeded then
          v_run := v_legacy.legacy_count;
          v_legacy_seeded := true;
        end if;
        continue;
      end if;

      if v_covered then
        if not (v_day = any(v_active_days)) then
          v_active_days := v_active_days || v_day;
        end if;
        v_run := v_run + 1;
        v_gap := 0;
        v_best := greatest(v_best, v_run);
      elsif v_day < v_today then
        -- Nur vollstaendig abgelaufene Tage sind Missed Days (Req. 14.11).
        v_gap := v_gap + 1;
        v_month := to_char(v_day, 'YYYY-MM');
        v_month_used := coalesce((v_month_budget ->> v_month)::integer, 0);
        if v_run > 0 and v_gap <= 2 and v_month_used < 2 then
          -- Protection erhaelt die Folge, ohne sie zu erhoehen.
          v_protected_days := v_protected_days || v_day;
          v_month_budget := jsonb_set(
            v_month_budget,
            array[v_month],
            to_jsonb(v_month_used + 1),
            true
          );
        else
          v_run := 0;
          v_gap := 0;
        end if;
      end if;
    end loop;

    -- Nur der Lauf des offenen Intervalls ist der Current Streak.
    if v_interval.ended_at is null then
      v_current := v_run;
    end if;
  end loop;

  -- Active Days schreiben (Status statt Tombstone, Revision nur bei Wechsel).
  update public.gamification_personal_active_days as active_day
  set state = 'inactive',
      projection_revision = active_day.projection_revision + 1,
      updated_at = now()
  where active_day.owner_account_id = p_actor
    and active_day.state = 'active'
    and not (active_day.domain_day = any(v_active_days));

  insert into public.gamification_personal_active_days (
    owner_account_id, domain_day, state, projection_revision
  )
  select p_actor, day, 'active', 1
  from unnest(v_active_days) as day
  on conflict (owner_account_id, domain_day) do update
    set state = 'active',
        projection_revision = case
          when public.gamification_personal_active_days.state is distinct from 'active'
            then public.gamification_personal_active_days.projection_revision + 1
          else public.gamification_personal_active_days.projection_revision
        end,
        updated_at = now();

  -- Protection Days schreiben.
  update public.gamification_protection_days as protection_day
  set state = 'released',
      projection_revision = protection_day.projection_revision + 1,
      updated_at = now()
  where protection_day.owner_account_id = p_actor
    and protection_day.state = 'protected'
    and not (protection_day.domain_day = any(v_protected_days));

  insert into public.gamification_protection_days (
    owner_account_id, domain_day, state, projection_revision
  )
  select p_actor, day, 'protected', 1
  from unnest(v_protected_days) as day
  on conflict (owner_account_id, domain_day) do update
    set state = 'protected',
        projection_revision = case
          when public.gamification_protection_days.state is distinct from 'protected'
            then public.gamification_protection_days.projection_revision + 1
          else public.gamification_protection_days.projection_revision
        end,
        updated_at = now();

  -- Streak-Projektion schreiben.
  insert into public.gamification_personal_streaks (
    owner_account_id, current_streak, best_streak, fold_revision, projection_revision
  ) values (p_actor, v_current, v_best, 1, 1)
  on conflict (owner_account_id) do update
    set current_streak = excluded.current_streak,
        best_streak = excluded.best_streak,
        fold_revision = case
          when (public.gamification_personal_streaks.current_streak,
                public.gamification_personal_streaks.best_streak)
               is distinct from (excluded.current_streak, excluded.best_streak)
            then public.gamification_personal_streaks.fold_revision + 1
          else public.gamification_personal_streaks.fold_revision
        end,
        projection_revision = case
          when (public.gamification_personal_streaks.current_streak,
                public.gamification_personal_streaks.best_streak)
               is distinct from (excluded.current_streak, excluded.best_streak)
            then public.gamification_personal_streaks.projection_revision + 1
          else public.gamification_personal_streaks.projection_revision
        end,
        updated_at = now();
end;
$function$;

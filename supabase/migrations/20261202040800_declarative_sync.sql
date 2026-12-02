SET local check_function_bodies = off;

CREATE TABLE "public"."gamification_protection_grants" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"    uuid                     NOT NULL,
  "household_id"        uuid,
  "source_type"         text                     NOT NULL,
  "source_key"          text                     NOT NULL,
  "source_date"         date,
  "state"               text                     NOT NULL DEFAULT 'active'::text,
  "projection_revision" bigint                   NOT NULL DEFAULT 1,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_protection_grants_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_protection_grants_projection_revision_check" CHECK ((projection_revision >= 0)),
  CONSTRAINT "gamification_protection_grants_source_shape_check"
    CHECK ((((source_type = 'streak_milestone'::text) AND (household_id IS NULL) AND (source_date IS NULL)) OR ((source_type = 'perfect_household_weeks'::text) AND (household_id IS
    NOT NULL) AND (source_date IS NOT NULL)) OR ((source_type = 'legacy_protection'::text) AND (household_id IS NULL) AND (source_date IS NOT NULL)))),
  CONSTRAINT "gamification_protection_grants_source_type_check"
    CHECK ((source_type = ANY (ARRAY['streak_milestone'::text, 'perfect_household_weeks'::text, 'legacy_protection'::text]))),
  CONSTRAINT "gamification_protection_grants_source_unique" UNIQUE (owner_account_id, source_type, source_key),
  CONSTRAINT "gamification_protection_grants_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'revoked'::text]))),
  CONSTRAINT "gamification_protection_grants_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_protection_grants"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_protection_grants" FROM "anon";

CREATE OR REPLACE FUNCTION private.apply_gamification_personal_reset_command (
  p_actor_account_id uuid,
  p_operation_id     uuid
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_effective_at timestamptz := clock_timestamp();
  v_reset_revision bigint;
  v_participation_revision bigint;
  v_response jsonb;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('gamification:reset:' || p_actor_account_id::text, 701)
  );
  -- Delete-Bypass haerten (Grok-Review #12): ein fremd gesetztes Flag gilt
  -- nicht; nur die eigenen Loeschungen oeffnen die Guards.
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);

  insert into public.gamification_personal_participation (
    owner_account_id, state, participation_revision, effective_at
  ) values (p_actor_account_id, 'disabled', 0, v_effective_at)
  on conflict (owner_account_id) do nothing;

  update public.gamification_personal_participation as participation
  set personal_reset_revision = participation.personal_reset_revision + 1,
      participation_revision = participation.participation_revision + 1,
      state = 'disabled',
      last_operation_id = p_operation_id,
      effective_at = v_effective_at
  where participation.owner_account_id = p_actor_account_id
  returning participation.personal_reset_revision,
            participation.participation_revision
       into v_reset_revision, v_participation_revision;

  -- Der offene Intervall endet an der verbindlichen Reset-Grenze; Historie
  -- und Migration Decision bleiben erhalten.
  update public.gamification_personal_intervals as interval_row
  set ended_at = v_effective_at
  where interval_row.owner_account_id = p_actor_account_id
    and interval_row.ended_at is null;

  delete from public.gamification_private_challenge_inputs
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_private_challenge_instances
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_xp_grants
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_achievement_states
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_personal_contributions
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_personal_active_days
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_protection_days
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_protection_grants
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_personal_streaks
  where owner_account_id = p_actor_account_id;

  -- Nur der Legacy Snapshot wird geloescht; die Decision bleibt.
  update public.gamification_legacy_migrations as migration
  set legacy_count = null,
      legacy_best = null,
      legacy_last_date = null
  where migration.owner_account_id = p_actor_account_id;

  -- Private Source Outcomes und ihre Evidence fallen weg; Operations und
  -- Command Results bleiben als append-only Historie erhalten.
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '1', true);
  delete from public.gamification_private_evidence
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_source_outcomes
  where scope_type = 'account' and scope_id = p_actor_account_id;

  -- Der Tages-Fold schreibt den geleerten Stand deterministisch nach.
  perform private.fold_gamification_personal_streak(p_actor_account_id);

  v_response := jsonb_build_object(
    'kind', 'personal_progress.reset',
    'personalResetRevision', v_reset_revision,
    'participationRevision', v_participation_revision,
    'effectiveAt', v_effective_at
  );
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
  return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
end;
$function$;

CREATE OR REPLACE FUNCTION private.backfill_gamification_protection_grants (
  p_owner_account_id uuid,
  p_timezone_name    text
)
  RETURNS void
  LANGUAGE sql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
  insert into public.gamification_protection_grants (
    owner_account_id, source_type, source_key, source_date, state, created_at
  )
  select protection_day.owner_account_id, 'legacy_protection', protection_day.domain_day::text,
         protection_day.domain_day, 'active',
         protection_day.domain_day::timestamp at time zone p_timezone_name
  from public.gamification_protection_days as protection_day
  where protection_day.owner_account_id = p_owner_account_id
    and protection_day.state = 'protected'
  on conflict (owner_account_id, source_type, source_key) do nothing;
$function$;

CREATE OR REPLACE FUNCTION private.fold_gamification_household_challenges (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_instance record;
  v_progress integer;
  v_new_state text;
  v_week_start date;
begin
  perform private.finalize_due_gamification_challenges(now());

  for v_instance in
    select instance.id, instance.household_id, instance.definition_id,
           instance.definition_version, instance.allowed_source_types,
           instance.target, instance.unit, instance.start_at, instance.end_at,
           instance.state, instance.progress, instance.rule_payload
    from public.gamification_household_challenge_instances as instance
    where instance.household_id = p_household_id
      and instance.state in ('active', 'completed')
      and instance.end_at > now()
    order by instance.created_at, instance.id
  loop
    insert into public.gamification_household_challenge_inputs (
      instance_id, household_id, event_id, state
    )
    select v_instance.id, p_household_id, event.event_id, 'active'
    from public.gamification_household_outcome_events as event
    where event.household_id = p_household_id
      and event.state = 'active'
      and event.source_type = any(v_instance.allowed_source_types)
      and event.occurred_at >= v_instance.start_at
      and event.occurred_at < v_instance.end_at
      and (
        v_instance.definition_id not in ('household-week-rescue', 'household-week-zero-waste')
        or event.source_type <> 'inventory_consumed'
        or exists (
          select 1
          from public.gamification_source_outcomes as outcome
          join private.inventory_consumed_outcome_payloads as payload
            on payload.household_id = p_household_id
            and payload.source_completion_id = outcome.source_completion_id
            and payload.state = 'active'
          where outcome.id = event.event_id
            and outcome.source_type = 'inventory_consumed'
            and private.inventory_consumed_is_rescued(outcome.occurred_at, payload.payload)
        )
      )
    on conflict (instance_id, event_id) do nothing;

    update public.gamification_household_challenge_inputs as input
    set state = 'excluded',
        projection_revision = input.projection_revision + 1,
        updated_at = now()
    from public.gamification_household_outcome_events as event
    where input.instance_id = v_instance.id
      and input.event_id = event.event_id
      and input.state = 'active'
      and (event.state <> 'active' or event.occurred_at >= v_instance.end_at);

    update public.gamification_household_challenge_inputs as input
    set state = 'active',
        projection_revision = input.projection_revision + 1,
        updated_at = now()
    from public.gamification_household_outcome_events as event
    where input.instance_id = v_instance.id
      and input.event_id = event.event_id
      and input.state = 'excluded'
      and event.state = 'active'
      and event.occurred_at >= v_instance.start_at
      and event.occurred_at < v_instance.end_at;

    if v_instance.definition_id = 'household-week-zero-waste' then
      select greatest(
        count(*) filter (where event.source_type = 'inventory_consumed')
        - count(*) filter (where event.source_type = 'inventory_wasted'),
        0
      )::integer
        into v_progress
      from public.gamification_household_challenge_inputs as input
      join public.gamification_household_outcome_events as event
        on event.household_id = input.household_id
        and event.event_id = input.event_id
      where input.instance_id = v_instance.id
        and input.state = 'active';
    else
      select count(*) into v_progress
      from public.gamification_household_challenge_inputs as input
      where input.instance_id = v_instance.id
        and input.state = 'active';
    end if;

    v_new_state := case
      when v_progress >= v_instance.target then 'completed'
      else 'active'
    end;

    update public.gamification_household_challenge_instances as instance
    set progress = v_progress,
        state = v_new_state,
        projection_revision = case
          when (instance.progress, instance.state) is distinct from (v_progress, v_new_state)
            then instance.projection_revision + 1
          else instance.projection_revision
        end,
        updated_at = now()
    where instance.id = v_instance.id;

    if v_new_state = 'completed' then
      insert into public.gamification_xp_grants (
        owner_account_id, rule_id, rule_version, awarded_xp,
        household_challenge_instance_id, state, projection_revision
      )
      select participation.owner_account_id, null, null, 50,
             v_instance.id, 'active', 1
      from public.gamification_household_participation as participation
      where participation.household_id = p_household_id
        and participation.state = 'enabled'
      on conflict (owner_account_id, household_challenge_instance_id)
        where household_challenge_instance_id is not null
      do update
        set state = 'active',
            projection_revision = case
              when public.gamification_xp_grants.state is distinct from 'active'
                then public.gamification_xp_grants.projection_revision + 1
              else public.gamification_xp_grants.projection_revision
            end,
            updated_at = now();
    else
      update public.gamification_xp_grants as grant_row
      set state = 'neutralized',
          projection_revision = grant_row.projection_revision + 1,
          updated_at = now()
      where grant_row.household_challenge_instance_id = v_instance.id
        and grant_row.state = 'active';
    end if;

    v_week_start := nullif(v_instance.rule_payload ->> 'weeklyWeekStart', '')::date;
    if v_week_start is not null then
      perform private.grant_gamification_protection_for_perfect_weeks(
        p_household_id,
        v_week_start
      );
    end if;
  end loop;
end;
$function$;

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
  v_earned_credits integer;
  v_protection_credits integer := 0;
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
  perform private.backfill_gamification_protection_grants(p_actor, v_tz);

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
        select count(*)::integer into v_earned_credits
        from public.gamification_protection_grants as grant_row
        where grant_row.owner_account_id = p_actor
          and grant_row.state = 'active'
          and grant_row.created_at < ((v_day + 1)::timestamp at time zone v_tz);
        v_protection_credits := least(
          5,
          greatest(0, v_earned_credits - coalesce(array_length(v_protected_days, 1), 0))
        );
        if v_run > 0 and v_gap <= 2 and v_protection_credits > 0 then
          -- Protection erhaelt die Folge, ohne sie zu erhoehen.
          v_protected_days := v_protected_days || v_day;
          v_protection_credits := v_protection_credits - 1;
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

  if v_best >= 30 then
    perform private.grant_gamification_protection_day(p_actor, 'streak_milestone', '30');
  end if;
  if v_best >= 60 then
    perform private.grant_gamification_protection_day(p_actor, 'streak_milestone', '60');
  end if;
  if v_best >= 100 then
    perform private.grant_gamification_protection_day(p_actor, 'streak_milestone', '100');
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION private.fold_gamification_private_challenges (
  p_actor uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_instance record;
  v_progress integer;
  v_new_state text;
begin
  perform private.finalize_due_gamification_challenges(now());

  for v_instance in
    select instance.id, instance.owner_account_id, instance.definition_id,
           instance.definition_version, instance.allowed_source_types,
           instance.target, instance.unit, instance.start_at, instance.end_at,
           instance.state, instance.progress, instance.rule_payload
    from public.gamification_private_challenge_instances as instance
    where instance.owner_account_id = p_actor
      and instance.state in ('active', 'completed')
      and instance.end_at > now()
    order by instance.created_at, instance.id
  loop
    -- Fehlende erlaubte Quellen im Fenster aufnehmen (keine vor dem Start).
    insert into public.gamification_private_challenge_inputs (
      instance_id, owner_account_id, source_outcome_id, state
    )
    select v_instance.id, p_actor, source.id, 'active'
    from (
      select outcome.id, outcome.source_type, outcome.occurred_at
      from public.gamification_source_outcomes as outcome
      where outcome.scope_type = 'account'
        and outcome.scope_id = p_actor
        and outcome.state = 'active'
      union
      select outcome.id, outcome.source_type, outcome.occurred_at
      from public.gamification_personal_contributions as contribution
      join public.gamification_source_outcomes as outcome
        on outcome.id = contribution.outcome_id
      where contribution.owner_account_id = p_actor
        and contribution.state = 'active'
        and outcome.state = 'active'
    ) as source
    where source.source_type = any(v_instance.allowed_source_types)
      and source.occurred_at >= v_instance.start_at
      and source.occurred_at < v_instance.end_at
    on conflict (instance_id, source_outcome_id) do nothing;

    -- Reversed oder aus dem Fenster verschobene Quellen ausschliessen,
    -- restaurierte wieder aufnehmen.
    update public.gamification_private_challenge_inputs as input
    set state = 'excluded',
        projection_revision = input.projection_revision + 1,
        updated_at = now()
    from public.gamification_source_outcomes as outcome
    where input.instance_id = v_instance.id
      and input.source_outcome_id = outcome.id
      and input.state = 'active'
      and (outcome.state <> 'active' or outcome.occurred_at >= v_instance.end_at);

    update public.gamification_private_challenge_inputs as input
    set state = 'active',
        projection_revision = input.projection_revision + 1,
        updated_at = now()
    from public.gamification_source_outcomes as outcome
    where input.instance_id = v_instance.id
      and input.source_outcome_id = outcome.id
      and input.state = 'excluded'
      and outcome.state = 'active'
      and outcome.occurred_at >= v_instance.start_at
      and outcome.occurred_at < v_instance.end_at;

    select count(*) into v_progress
    from public.gamification_private_challenge_inputs as input
    where input.instance_id = v_instance.id
      and input.state = 'active';

    v_new_state := case
      when v_progress >= v_instance.target then 'completed'
      else 'active'
    end;

    update public.gamification_private_challenge_instances as instance
    set progress = v_progress,
        state = v_new_state,
        projection_revision = case
          when (instance.progress, instance.state) is distinct from (v_progress, v_new_state)
            then instance.projection_revision + 1
          else instance.projection_revision
        end,
        updated_at = now()
    where instance.id = v_instance.id;
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION private.gamification_prepare_account_deletion (
  p_account_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  -- Delete-Bypass haerten (Grok-Review #12): ein fremd gesetztes Flag gilt
  -- nicht; nur die eigenen Loeschungen oeffnen die Guards.
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
  -- Append-only-Sperren der Historie-Tabellen (Evidence, Intervalle,
  -- Zeitversionen, Command Results) transaktionslokal oeffnen — einzig die
  -- Lifecycle-Folds duerfen loeschen (31/32 Guards).
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '1', true);

  -- Verknuepfte XP Grants neutralisieren, dann die privaten Links loeschen.
  update public.gamification_xp_grants as grant_row
  set state = 'neutralized',
      projection_revision = grant_row.projection_revision + 1,
      updated_at = now()
  where grant_row.owner_account_id = p_account_id
    and grant_row.state = 'active';

  delete from public.gamification_personal_contributions
  where owner_account_id = p_account_id;

  delete from public.gamification_private_challenge_inputs
  where owner_account_id = p_account_id;
  delete from public.gamification_private_challenge_instances
  where owner_account_id = p_account_id;
  delete from public.gamification_xp_grants
  where owner_account_id = p_account_id;
  delete from public.gamification_achievement_states
  where owner_account_id = p_account_id;
  delete from public.gamification_personal_active_days
  where owner_account_id = p_account_id;
  delete from public.gamification_protection_days
  where owner_account_id = p_account_id;
  delete from public.gamification_protection_grants
  where owner_account_id = p_account_id;
  delete from public.gamification_personal_streaks
  where owner_account_id = p_account_id;
  delete from public.gamification_legacy_migrations
  where owner_account_id = p_account_id;

  delete from public.gamification_personal_intervals
  where owner_account_id = p_account_id;
  delete from public.gamification_personal_participation
  where owner_account_id = p_account_id;
  delete from public.gamification_household_intervals
  where owner_account_id = p_account_id;
  delete from public.gamification_household_participation
  where owner_account_id = p_account_id;
  delete from public.gamification_account_timezone_versions
  where owner_account_id = p_account_id;

  delete from public.gamification_private_evidence
  where owner_account_id = p_account_id;
  delete from public.gamification_source_outcomes
  where scope_type = 'account' and scope_id = p_account_id;
  delete from public.gamification_source_operations
  where actor_account_id = p_account_id;
  delete from public.gamification_command_results
  where actor_account_id = p_account_id;

  -- Private Meal Logs und Food Entries folgen den Account-Loeschregeln.
  delete from public.food_entries where user_id = p_account_id;
  delete from public.private_meal_logs where owner_account_id = p_account_id;
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
end;
$function$;

CREATE OR REPLACE FUNCTION private.grant_gamification_protection_day (
  p_owner_account_id uuid,
  p_source_type      text,
  p_source_key       text,
  p_household_id     uuid DEFAULT NULL::uuid,
  p_source_date      date DEFAULT NULL::date
)
  RETURNS boolean
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_grants integer;
  v_used integer;
begin
  if p_owner_account_id is null or p_source_type is null or p_source_key is null then
    raise exception using errcode = '22023', message = 'gamification_protection_grant_input_required';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('gamification-protection:' || p_owner_account_id::text, 0)
  );

  if exists (
    select 1
    from public.gamification_protection_grants as grant_row
    where grant_row.owner_account_id = p_owner_account_id
      and grant_row.source_type = p_source_type
      and grant_row.source_key = p_source_key
  ) then
    return false;
  end if;

  select count(*)::integer into v_grants
  from public.gamification_protection_grants as grant_row
  where grant_row.owner_account_id = p_owner_account_id
    and grant_row.state = 'active';

  select count(*)::integer into v_used
  from public.gamification_protection_days as protection_day
  where protection_day.owner_account_id = p_owner_account_id
    and protection_day.state = 'protected';

  if v_grants - v_used >= 5 then
    return false;
  end if;

  insert into public.gamification_protection_grants (
    owner_account_id, household_id, source_type, source_key, source_date, state
  ) values (
    p_owner_account_id, p_household_id, p_source_type, p_source_key, p_source_date, 'active'
  );
  return true;
end;
$function$;

CREATE OR REPLACE FUNCTION private.grant_gamification_protection_for_perfect_weeks (
  p_household_id uuid,
  p_week_start   date
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_perfect_weeks boolean;
begin
  select coalesce(bool_and(week_is_perfect), false)
    into v_perfect_weeks
  from (
    select (
      select count(*) = 3 and coalesce(bool_and(instance.state = 'completed'), false)
      from public.gamification_household_challenge_instances as instance
      where instance.household_id = p_household_id
        and nullif(instance.rule_payload ->> 'weeklyWeekStart', '')::date
          = p_week_start - (week_offset.offset_count * 7)
        and instance.definition_id in (
          'household-week-rescue',
          'household-week-cooking',
          'household-week-consumption',
          'household-week-plan',
          'household-week-shopping',
          'household-week-zero-waste'
        )
    ) as week_is_perfect
    from generate_series(0, 3) as week_offset(offset_count)
  ) as recent_weeks;

  if v_perfect_weeks then
    perform private.grant_gamification_protection_day(
      participation.owner_account_id,
      'perfect_household_weeks',
      p_household_id::text || ':' || p_week_start::text,
      p_household_id,
      p_week_start
    )
    from public.gamification_household_participation as participation
    where participation.household_id = p_household_id
      and participation.state = 'enabled';
  end if;
end;
$function$;

ALTER TABLE "public"."gamification_protection_grants"
  ADD CONSTRAINT "gamification_protection_grants_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_protection_grants"
  ADD CONSTRAINT "gamification_protection_grants_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

CREATE INDEX gamification_protection_grants_cursor_idx ON public.gamification_protection_grants USING btree (owner_account_id, projection_revision, id);

CREATE TRIGGER gamification_protection_grants_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_protection_grants
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE POLICY "gamification_protection_grants_own_read" ON "public"."gamification_protection_grants"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

REVOKE ALL ON FUNCTION "private"."backfill_gamification_protection_grants"(uuid, text) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."grant_gamification_protection_day"(uuid, text, text, uuid, date) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."grant_gamification_protection_for_perfect_weeks"(uuid, date) FROM PUBLIC;

REVOKE ALL ON TABLE "public"."gamification_protection_grants" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_protection_grants" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_protection_grants" TO "service_role";

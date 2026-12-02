SET local check_function_bodies = off;

CREATE TABLE "public"."gamification_legacy_migrations" (
  "id"               uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id" uuid                     NOT NULL,
  "decision"         text                     NOT NULL,
  "legacy_count"     integer,
  "legacy_best"      integer,
  "legacy_last_date" date,
  "decided_at"       timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"    bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_legacy_migrations_account_unique" UNIQUE (owner_account_id),
  CONSTRAINT "gamification_legacy_migrations_best_check" CHECK (((legacy_best IS NULL) OR (legacy_best >= 0))),
  CONSTRAINT "gamification_legacy_migrations_count_check" CHECK (((legacy_count IS NULL) OR (legacy_count >= 0))),
  CONSTRAINT "gamification_legacy_migrations_decision_check" CHECK ((decision = ANY (ARRAY['import'::text, 'restart'::text]))),
  CONSTRAINT "gamification_legacy_migrations_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_legacy_migrations_snapshot_check"
    CHECK ((((decision = 'restart'::text) AND (legacy_count IS NULL) AND (legacy_best IS NULL) AND (legacy_last_date IS NULL)) OR ((decision = 'import'::text) AND (legacy_count IS
    NOT NULL) AND (legacy_best IS NOT NULL) AND (legacy_count <= legacy_best) AND ((legacy_count > 0) = (legacy_last_date IS NOT NULL))))),
  CONSTRAINT "gamification_legacy_migrations_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_legacy_migrations"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_legacy_migrations" FROM "anon";

CREATE TABLE "public"."gamification_personal_active_days" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"    uuid                     NOT NULL,
  "domain_day"          date                     NOT NULL,
  "state"               text                     NOT NULL,
  "projection_revision" bigint                   NOT NULL DEFAULT 1,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_personal_active_days_day_unique" UNIQUE (owner_account_id, domain_day),
  CONSTRAINT "gamification_personal_active_days_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_personal_active_days_projection_revision_check" CHECK ((projection_revision >= 0)),
  CONSTRAINT "gamification_personal_active_days_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'inactive'::text]))),
  CONSTRAINT "gamification_personal_active_days_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_personal_active_days"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_personal_active_days" FROM "anon";

CREATE TABLE "public"."gamification_personal_streaks" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"    uuid                     NOT NULL,
  "current_streak"      integer                  NOT NULL DEFAULT 0,
  "best_streak"         integer                  NOT NULL DEFAULT 0,
  "fold_revision"       bigint                   NOT NULL DEFAULT 1,
  "projection_revision" bigint                   NOT NULL DEFAULT 1,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_personal_streaks_account_unique" UNIQUE (owner_account_id),
  CONSTRAINT "gamification_personal_streaks_best_check" CHECK ((best_streak >= 0)),
  CONSTRAINT "gamification_personal_streaks_current_check" CHECK ((current_streak >= 0)),
  CONSTRAINT "gamification_personal_streaks_fold_revision_check" CHECK ((fold_revision >= 0)),
  CONSTRAINT "gamification_personal_streaks_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_personal_streaks_projection_revision_check" CHECK ((projection_revision >= 0)),
  CONSTRAINT "gamification_personal_streaks_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_personal_streaks"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_personal_streaks" FROM "anon";

CREATE TABLE "public"."gamification_protection_days" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"    uuid                     NOT NULL,
  "domain_day"          date                     NOT NULL,
  "state"               text                     NOT NULL,
  "projection_revision" bigint                   NOT NULL DEFAULT 1,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_protection_days_day_unique" UNIQUE (owner_account_id, domain_day),
  CONSTRAINT "gamification_protection_days_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_protection_days_projection_revision_check" CHECK ((projection_revision >= 0)),
  CONSTRAINT "gamification_protection_days_state_check" CHECK ((state = ANY (ARRAY['protected'::text, 'released'::text]))),
  CONSTRAINT "gamification_protection_days_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_protection_days"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_protection_days" FROM "anon";

CREATE OR REPLACE FUNCTION private.apply_gamification_participation_command (
  p_actor_account_id uuid,
  p_operation_id     uuid,
  p_command          jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_kind text := p_command ->> 'kind';
  v_state text := case when v_kind like '%.enable' then 'enabled' else 'disabled' end;
  v_effective_at timestamptz := clock_timestamp();
  v_participation_revision bigint;
  v_timezone_revision bigint;
  v_household_id uuid;
  v_previous_state text;
  v_previous_revision bigint;
  v_response jsonb;
begin
  if v_kind like 'household_participation.%' then
    v_household_id := private.gamification_uuid(p_command ->> 'householdId', 'householdId');
    if not exists (
      select 1
      from public.household_members as member
      where member.household_id = v_household_id
        and member.user_id = p_actor_account_id
    ) then
      raise exception using errcode = '42501', message = 'gamification_membership_required';
    end if;

    insert into public.gamification_household_participation (
      owner_account_id,
      household_id,
      state,
      participation_revision,
      effective_at
    ) values (
      p_actor_account_id,
      v_household_id,
      'disabled',
      0,
      v_effective_at
    ) on conflict (owner_account_id, household_id) do nothing;

    select participation.state, participation.participation_revision
      into v_previous_state, v_previous_revision
    from public.gamification_household_participation as participation
    where participation.owner_account_id = p_actor_account_id
      and participation.household_id = v_household_id
    for update;

    if v_previous_state = v_state then
      v_response := jsonb_build_object(
        'kind', v_kind,
        'state', v_previous_state,
        'revision', v_previous_revision,
        'operationId', p_operation_id::text,
        'effectiveAt', v_effective_at
      );
      return jsonb_build_object('resultCode', 'noop', 'response', v_response);
    end if;

    if v_state = 'enabled' then
      select timezone_version.timezone_revision
        into v_timezone_revision
      from public.gamification_household_timezone_versions as timezone_version
      where timezone_version.household_id = v_household_id
        and timezone_version.effective_at <= v_effective_at
      order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
      limit 1;
      if v_timezone_revision is null then
        raise exception using errcode = '22023', message = 'gamification_household_timezone_required';
      end if;
    end if;

    v_participation_revision := v_previous_revision + 1;
    update public.gamification_household_participation as participation
    set state = v_state,
        participation_revision = v_participation_revision,
        last_operation_id = p_operation_id,
        effective_at = v_effective_at
    where participation.owner_account_id = p_actor_account_id
      and participation.household_id = v_household_id;

    if v_state = 'enabled' then
      insert into public.gamification_household_intervals (
        owner_account_id,
        household_id,
        start_revision,
        started_at,
        timezone_revision
      ) values (
        p_actor_account_id,
        v_household_id,
        v_participation_revision,
        v_effective_at,
        v_timezone_revision
      );
    else
      update public.gamification_household_intervals as interval_row
      set ended_at = v_effective_at
      where interval_row.owner_account_id = p_actor_account_id
        and interval_row.household_id = v_household_id
        and interval_row.ended_at is null;
    end if;

    v_response := jsonb_build_object(
      'kind', v_kind,
      'state', v_state,
      'revision', v_participation_revision,
      'operationId', p_operation_id::text,
      'effectiveAt', v_effective_at
    );
    return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
  end if;

  insert into public.gamification_personal_participation (
    owner_account_id,
    state,
    participation_revision,
    effective_at
  ) values (
    p_actor_account_id,
    'disabled',
    0,
    v_effective_at
  ) on conflict (owner_account_id) do nothing;

  select participation.state, participation.participation_revision
    into v_previous_state, v_previous_revision
  from public.gamification_personal_participation as participation
  where participation.owner_account_id = p_actor_account_id
  for update;

  if v_previous_state = v_state then
    v_response := jsonb_build_object(
      'kind', v_kind,
      'state', v_previous_state,
      'revision', v_previous_revision,
      'operationId', p_operation_id::text,
      'effectiveAt', v_effective_at
    );
    return jsonb_build_object('resultCode', 'noop', 'response', v_response);
  end if;

  if v_state = 'enabled' then
    select timezone_version.timezone_revision
      into v_timezone_revision
    from public.gamification_account_timezone_versions as timezone_version
    where timezone_version.owner_account_id = p_actor_account_id
      and timezone_version.effective_at <= v_effective_at
    order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
    limit 1;
    if v_timezone_revision is null then
      raise exception using errcode = '22023', message = 'gamification_account_timezone_required';
    end if;
  end if;

  v_participation_revision := v_previous_revision + 1;
  update public.gamification_personal_participation as participation
  set state = v_state,
      participation_revision = v_participation_revision,
      last_operation_id = p_operation_id,
      effective_at = v_effective_at
  where participation.owner_account_id = p_actor_account_id;

  if v_state = 'enabled' then
    insert into public.gamification_personal_intervals (
      owner_account_id,
      start_revision,
      started_at,
      timezone_revision
    ) values (
      p_actor_account_id,
      v_participation_revision,
      v_effective_at,
      v_timezone_revision
    );
  else
    update public.gamification_personal_intervals as interval_row
    set ended_at = v_effective_at
    where interval_row.owner_account_id = p_actor_account_id
      and interval_row.ended_at is null;
  end if;

  -- Opt-out beendet den Current Streak ohne Protection-Verbrauch, Re-enable
  -- startet ihn bei null (Requirements 14.25 und 14.26): derselbe
  -- chronologische Tages-Fold rechnet den bestaetigten Intervallstand nach.
  perform private.fold_gamification_personal_streak(p_actor_account_id);

  v_response := jsonb_build_object(
    'kind', v_kind,
    'state', v_state,
    'revision', v_participation_revision,
    'operationId', p_operation_id::text,
    'effectiveAt', v_effective_at
  );
  return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
end;
$function$;

CREATE OR REPLACE FUNCTION private.fold_gamification_personal_projection (
  p_scope_type           text,
  p_scope_id             uuid,
  p_source_type          text,
  p_source_completion_id uuid,
  p_evidence_id          uuid,
  p_result_state         text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_outcome_id uuid;
  v_occurred_at timestamptz;
  v_actor uuid;
  v_personal_ok boolean := false;
  v_household_ok boolean := false;
  v_participation_ok boolean := false;
  v_contribution_id uuid;
  v_rule_id text;
  v_rule_version integer;
  v_awarded_xp integer;
  v_definition record;
  v_active_outcomes bigint;
  v_active_contributions bigint;
  v_count bigint;
  v_new_state text;
begin
  select outcome.id, outcome.occurred_at
    into v_outcome_id, v_occurred_at
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = p_scope_type
    and outcome.scope_id = p_scope_id
    and outcome.source_type = p_source_type
    and outcome.source_completion_id = p_source_completion_id;
  if v_outcome_id is null then
    raise exception using errcode = '0A000', message = 'gamification_projection_outcome_missing';
  end if;

  if p_scope_type = 'account' then
    v_actor := p_scope_id;
  else
    select evidence.actor_account_id into v_actor
    from public.gamification_household_evidence as evidence
    where evidence.id = p_evidence_id;
  end if;
  if v_actor is null then
    raise exception using errcode = '0A000', message = 'gamification_projection_actor_missing';
  end if;

  -- Participation gates (Design 9.2): eine Contribution braucht beide aktiven
  -- Intervalle bei occurred_at, private XP das persoenliche Intervall.
  -- Reversal neutralisiert unabhaengig von einer erneuten Pruefung.
  if p_result_state = 'active' then
    select exists (
      select 1
      from public.gamification_personal_intervals as personal_interval
      where personal_interval.owner_account_id = v_actor
        and personal_interval.started_at <= v_occurred_at
        and (personal_interval.ended_at is null or v_occurred_at < personal_interval.ended_at)
    ) into v_personal_ok;

    if p_scope_type = 'household' then
      select exists (
        select 1
        from public.gamification_household_intervals as household_interval
        where household_interval.owner_account_id = v_actor
          and household_interval.household_id = p_scope_id
          and household_interval.started_at <= v_occurred_at
          and (household_interval.ended_at is null or v_occurred_at < household_interval.ended_at)
      ) into v_household_ok;
    end if;

    v_participation_ok := case
      when p_scope_type = 'account' then v_personal_ok
      else v_personal_ok and v_household_ok
    end;
  end if;

  -- Personal Contribution (nur Household Outcomes; private Meal Logs brauchen
  -- keine Contribution-Zeile, Design 9.2).
  if p_scope_type = 'household' then
    if p_result_state = 'active' and v_participation_ok then
      insert into public.gamification_personal_contributions (
        owner_account_id, household_id, outcome_id, state, projection_revision
      ) values (v_actor, p_scope_id, v_outcome_id, 'active', 1)
      on conflict (owner_account_id, outcome_id) do update
        set state = 'active',
            projection_revision = case
              when public.gamification_personal_contributions.state is distinct from 'active'
                then public.gamification_personal_contributions.projection_revision + 1
              else public.gamification_personal_contributions.projection_revision
            end,
            updated_at = now()
      returning id into v_contribution_id;
    elsif p_result_state <> 'active' then
      update public.gamification_personal_contributions as contribution
      set state = 'reversed',
          projection_revision = contribution.projection_revision + 1,
          updated_at = now()
      where contribution.owner_account_id = v_actor
        and contribution.outcome_id = v_outcome_id
        and contribution.state = 'active'
      returning contribution.id into v_contribution_id;
    end if;
  end if;

  -- XP Grant: genau eine Referenz, versionierte Regel (Design 9.3).
  select rule.rule_id, rule.rule_version, rule.awarded_xp
    into v_rule_id, v_rule_version, v_awarded_xp
  from public.gamification_xp_rules as rule
  where rule.allowed_source_types @> array[p_source_type]
  order by rule.rule_version desc
  limit 1;

  if v_rule_id is not null then
    if p_result_state = 'active' then
      if p_scope_type = 'account' and v_participation_ok then
        insert into public.gamification_xp_grants (
          owner_account_id, rule_id, rule_version, awarded_xp,
          source_outcome_id, state, projection_revision
        ) values (v_actor, v_rule_id, v_rule_version, v_awarded_xp,
                  v_outcome_id, 'active', 1)
        on conflict (owner_account_id, rule_id, rule_version, source_outcome_id)
          where source_outcome_id is not null
        do update
          set state = 'active',
              projection_revision = case
                when public.gamification_xp_grants.state is distinct from 'active'
                  then public.gamification_xp_grants.projection_revision + 1
                else public.gamification_xp_grants.projection_revision
              end,
              updated_at = now();
      elsif p_scope_type = 'household' and v_contribution_id is not null then
        insert into public.gamification_xp_grants (
          owner_account_id, rule_id, rule_version, awarded_xp,
          contribution_id, state, projection_revision
        ) values (v_actor, v_rule_id, v_rule_version, v_awarded_xp,
                  v_contribution_id, 'active', 1)
        on conflict (owner_account_id, rule_id, rule_version, contribution_id)
          where contribution_id is not null
        do update
          set state = 'active',
              projection_revision = case
                when public.gamification_xp_grants.state is distinct from 'active'
                  then public.gamification_xp_grants.projection_revision + 1
                else public.gamification_xp_grants.projection_revision
              end,
              updated_at = now();
      end if;
    else
      update public.gamification_xp_grants as grant_row
      set state = 'neutralized',
          projection_revision = grant_row.projection_revision + 1,
          updated_at = now()
      where grant_row.owner_account_id = v_actor
        and grant_row.state = 'active'
        and (
          grant_row.source_outcome_id = v_outcome_id
          or (v_contribution_id is not null and grant_row.contribution_id = v_contribution_id)
        );
    end if;
  end if;

  -- Achievement States: Schwellen aus unveraenderlichen Definitionen (Design 9.4).
  for v_definition in
    select definition.definition_id, definition.definition_version,
           definition.threshold, definition.unit, definition.allowed_source_types
    from public.gamification_achievement_definitions as definition
    where definition.allowed_source_types @> array[p_source_type]
    order by definition.definition_id, definition.definition_version
  loop
    select count(*) into v_active_outcomes
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = 'account'
      and outcome.scope_id = v_actor
      and outcome.state = 'active'
      and outcome.source_type = any(v_definition.allowed_source_types);

    select count(*) into v_active_contributions
    from public.gamification_personal_contributions as contribution
    join public.gamification_source_outcomes as outcome
      on outcome.id = contribution.outcome_id
    where contribution.owner_account_id = v_actor
      and contribution.state = 'active'
      and outcome.state = 'active'
      and outcome.source_type = any(v_definition.allowed_source_types);

    v_count := case v_definition.unit
      when 'active_outcomes' then v_active_outcomes + v_active_contributions
      when 'active_personal_contributions' then v_active_contributions
      when 'active_meal_logs' then v_active_outcomes
      else 0
    end;
    v_new_state := case when v_count >= v_definition.threshold then 'unlocked' else 'locked' end;

    insert into public.gamification_achievement_states (
      owner_account_id, definition_id, definition_version, state, unlocked_at, projection_revision
    ) values (
      v_actor, v_definition.definition_id, v_definition.definition_version, v_new_state,
      case when v_new_state = 'unlocked' then now() else null end, 1
    )
    on conflict (owner_account_id, definition_id, definition_version) do update
      set state = excluded.state,
          unlocked_at = case
            when public.gamification_achievement_states.state = 'unlocked'
              then public.gamification_achievement_states.unlocked_at
            when excluded.state = 'unlocked' then now()
            else public.gamification_achievement_states.unlocked_at
          end,
          projection_revision = case
            when public.gamification_achievement_states.state is distinct from excluded.state
              then public.gamification_achievement_states.projection_revision + 1
            else public.gamification_achievement_states.projection_revision
          end,
          updated_at = now();
  end loop;

  -- Tages-Fold (Task 14.1): Active Days, Protection und Streak folgen dem
  -- selben bestaetigten Stand im selben Projection-Savepoint.
  perform private.fold_gamification_personal_streak(v_actor);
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
  v_anchor date;
  v_day date;
  v_day_start timestamptz;
  v_in_interval boolean;
  v_covered boolean;
  v_run_alive boolean := false;
  v_gap integer := 0;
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
    v_anchor := v_legacy.legacy_last_date;
  else
    select min(day) into v_anchor
    from (
      select outcome.domain_day as day
      from public.gamification_source_outcomes as outcome
      where outcome.scope_type = 'account'
        and outcome.scope_id = p_actor
        and outcome.state = 'active'
      union
      select outcome.domain_day as day
      from public.gamification_personal_contributions as contribution
      join public.gamification_source_outcomes as outcome
        on outcome.id = contribution.outcome_id
      where contribution.owner_account_id = p_actor
        and contribution.state = 'active'
        and outcome.state = 'active'
    ) as active_day_candidates;
  end if;
  if v_reset_boundary is not null and v_anchor is not null then
    v_anchor := greatest(v_anchor, v_reset_boundary);
  end if;

  if v_legacy_anchor then
    v_current := v_legacy.legacy_count;
    v_best := v_legacy.legacy_best;
    v_run_alive := true;
  end if;

  if v_anchor is not null and v_anchor < v_today then
    for v_day in
      select generate_series(v_anchor, v_today - 1, interval '1 day')::date
    loop
      -- Der Legacy-Ankertag selbst bleibt ungezaehlt und ungeschuetzt
      -- (Requirements 14.29 und 14.31).
      if v_legacy_anchor and v_day = v_anchor then
        continue;
      end if;

      v_day_start := v_day::timestamp at time zone v_tz;
      select exists (
        select 1
        from public.gamification_personal_intervals as personal_interval
        where personal_interval.owner_account_id = p_actor
          and personal_interval.started_at < v_day_start + interval '1 day'
          and (
            personal_interval.ended_at is null
            or personal_interval.ended_at > v_day_start
          )
      ) into v_in_interval;

      v_covered := v_reset_boundary is null or v_day >= v_reset_boundary;
      if v_covered then
        select exists (
          select 1
          from public.gamification_source_outcomes as outcome
          where outcome.scope_type = 'account'
            and outcome.scope_id = p_actor
            and outcome.state = 'active'
            and outcome.domain_day = v_day
        ) or exists (
          select 1
          from public.gamification_personal_contributions as contribution
          join public.gamification_source_outcomes as outcome
            on outcome.id = contribution.outcome_id
          where contribution.owner_account_id = p_actor
            and contribution.state = 'active'
            and outcome.state = 'active'
            and outcome.domain_day = v_day
        ) into v_covered;
      end if;

      if v_covered then
        v_active_days := v_active_days || v_day;
      end if;

      if not v_in_interval then
        -- Ausserhalb der Teilnahme: Lauf endet ohne Protection-Verbrauch.
        v_run_alive := false;
        v_current := 0;
        v_gap := 0;
      elsif v_covered then
        v_current := case when v_run_alive then v_current + 1 else 1 end;
        v_run_alive := true;
        v_gap := 0;
        v_best := greatest(v_best, v_current);
      else
        v_gap := v_gap + 1;
        v_month := to_char(v_day, 'YYYY-MM');
        v_month_used := coalesce((v_month_budget ->> v_month)::integer, 0);
        if v_run_alive and v_gap <= 2 and v_month_used < 2 then
          -- Protection erhaelt die Folge, ohne sie zu erhoehen.
          v_protected_days := v_protected_days || v_day;
          v_month_budget := jsonb_set(
            v_month_budget,
            array[v_month],
            to_jsonb(v_month_used + 1),
            true
          );
        else
          v_run_alive := false;
          v_current := 0;
          v_gap := 0;
        end if;
      end if;
    end loop;
  end if;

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

ALTER TABLE "public"."gamification_legacy_migrations"
  ADD CONSTRAINT "gamification_legacy_migrations_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_personal_active_days"
  ADD CONSTRAINT "gamification_personal_active_days_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_personal_streaks"
  ADD CONSTRAINT "gamification_personal_streaks_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_protection_days"
  ADD CONSTRAINT "gamification_protection_days_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

CREATE INDEX gamification_personal_active_days_cursor_idx ON public.gamification_personal_active_days USING btree (owner_account_id, projection_revision, id);

CREATE INDEX gamification_protection_days_cursor_idx ON public.gamification_protection_days USING btree (owner_account_id, projection_revision, id);

CREATE POLICY "gamification_legacy_migrations_own_read" ON "public"."gamification_legacy_migrations"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_personal_active_days_own_read" ON "public"."gamification_personal_active_days"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_personal_streaks_own_read" ON "public"."gamification_personal_streaks"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_protection_days_own_read" ON "public"."gamification_protection_days"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

REVOKE ALL ON FUNCTION "private"."fold_gamification_personal_streak"(uuid) FROM PUBLIC;

REVOKE ALL ON TABLE "public"."gamification_legacy_migrations" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_legacy_migrations" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_legacy_migrations" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_personal_active_days" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_personal_active_days" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_personal_active_days" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_personal_streaks" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_personal_streaks" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_personal_streaks" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_protection_days" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_protection_days" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_protection_days" TO "service_role";

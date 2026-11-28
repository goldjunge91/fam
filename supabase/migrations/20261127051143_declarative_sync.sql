SET local check_function_bodies = off;

CREATE TABLE "public"."gamification_household_challenge_inputs" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "instance_id"         uuid                     NOT NULL,
  "household_id"        uuid                     NOT NULL,
  "event_id"            uuid                     NOT NULL,
  "state"               text                     NOT NULL,
  "projection_revision" bigint                   NOT NULL DEFAULT 1,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_household_challenge_inputs_event_unique" UNIQUE (instance_id, event_id),
  CONSTRAINT "gamification_household_challenge_inputs_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_challenge_inputs_projection_revision_che" CHECK ((projection_revision >= 0)),
  CONSTRAINT "gamification_household_challenge_inputs_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'excluded'::text]))),
  CONSTRAINT "gamification_household_challenge_inputs_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_household_challenge_inputs"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_challenge_inputs" FROM "anon", "authenticated";

CREATE TABLE "public"."gamification_household_challenge_instances" (
  "id"                   uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "household_id"         uuid                     NOT NULL,
  "definition_id"        text                     NOT NULL,
  "definition_version"   integer                  NOT NULL,
  "allowed_source_types" text[]                   NOT NULL DEFAULT '{}'::text[],
  "target"               integer                  NOT NULL,
  "unit"                 text                     NOT NULL,
  "start_at"             timestamp with time zone NOT NULL,
  "end_at"               timestamp with time zone NOT NULL,
  "timezone_basis"       text                     NOT NULL DEFAULT 'household'::text,
  "timezone_name"        text                     NOT NULL,
  "rule_payload"         jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "state"                text                     NOT NULL,
  "progress"             integer                  NOT NULL DEFAULT 0,
  "frozen_at"            timestamp with time zone,
  "last_operation_id"    uuid,
  "projection_revision"  bigint                   NOT NULL DEFAULT 1,
  "sync_revision"        bigint                   NOT NULL DEFAULT 1,
  "created_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"           timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_household_challenge_instances_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_challenge_instances_progress_check" CHECK ((progress >= 0)),
  CONSTRAINT "gamification_household_challenge_instances_projection_revision_" CHECK ((projection_revision >= 0)),
  CONSTRAINT "gamification_household_challenge_instances_state_check"
    CHECK ((state = ANY (ARRAY['available'::text, 'active'::text, 'completed'::text, 'cancelled'::text, 'expired'::text]))),
  CONSTRAINT "gamification_household_challenge_instances_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_household_challenge_instances_target_check" CHECK ((target > 0)),
  CONSTRAINT "gamification_household_challenge_instances_timezone_basis_check" CHECK ((timezone_basis = 'household'::text)),
  CONSTRAINT "gamification_household_challenge_instances_window_check" CHECK ((end_at > start_at))
);

ALTER TABLE "public"."gamification_household_challenge_instances"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_challenge_instances" FROM "anon";

CREATE TABLE "public"."gamification_household_outcome_events" (
  "id"            uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "household_id"  uuid                     NOT NULL,
  "event_id"      uuid                     NOT NULL,
  "source_type"   text                     NOT NULL,
  "occurred_at"   timestamp with time zone NOT NULL,
  "domain_day"    date                     NOT NULL,
  "state"         text                     NOT NULL,
  "sync_revision" bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_household_outcome_events_event_unique" UNIQUE (household_id, event_id),
  CONSTRAINT "gamification_household_outcome_events_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_outcome_events_source_type_check"
    CHECK
    ((source_type = ANY (ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text, 'inventory_consumed'::text,
    'recipe_contributed'::text]))),
  CONSTRAINT "gamification_household_outcome_events_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'reversed'::text]))),
  CONSTRAINT "gamification_household_outcome_events_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_household_outcome_events"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_outcome_events" FROM "anon", "authenticated";

CREATE TABLE "public"."gamification_household_progress_weeks" (
  "id"                        uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "household_id"              uuid                     NOT NULL,
  "week_start"                date                     NOT NULL,
  "cooking_session_count"     integer                  NOT NULL DEFAULT 0,
  "shopping_run_count"        integer                  NOT NULL DEFAULT 0,
  "meal_plan_count"           integer                  NOT NULL DEFAULT 0,
  "inventory_consume_count"   integer                  NOT NULL DEFAULT 0,
  "recipe_contribution_count" integer                  NOT NULL DEFAULT 0,
  "active_days"               integer                  NOT NULL DEFAULT 0,
  "projection_revision"       bigint                   NOT NULL DEFAULT 1,
  "sync_revision"             bigint                   NOT NULL DEFAULT 1,
  "created_at"                timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"                timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_household_progress_weeks_counts_check"
    CHECK
    (((cooking_session_count >= 0) AND (shopping_run_count >= 0) AND (meal_plan_count >= 0) AND (inventory_consume_count >= 0) AND (recipe_contribution_count >= 0) AND (active_days
    >= 0))),
  CONSTRAINT "gamification_household_progress_weeks_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_progress_weeks_projection_revision_check" CHECK ((projection_revision >= 0)),
  CONSTRAINT "gamification_household_progress_weeks_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_household_progress_weeks_week_unique" UNIQUE (household_id, week_start)
);

ALTER TABLE "public"."gamification_household_progress_weeks"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_progress_weeks" FROM "anon";

CREATE TABLE "public"."gamification_private_challenge_inputs" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "instance_id"         uuid                     NOT NULL,
  "owner_account_id"    uuid                     NOT NULL,
  "source_outcome_id"   uuid                     NOT NULL,
  "state"               text                     NOT NULL,
  "projection_revision" bigint                   NOT NULL DEFAULT 1,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_private_challenge_inputs_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_private_challenge_inputs_projection_revision_check" CHECK ((projection_revision >= 0)),
  CONSTRAINT "gamification_private_challenge_inputs_source_unique" UNIQUE (instance_id, source_outcome_id),
  CONSTRAINT "gamification_private_challenge_inputs_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'excluded'::text]))),
  CONSTRAINT "gamification_private_challenge_inputs_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_private_challenge_inputs"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_private_challenge_inputs" FROM "anon";

CREATE TABLE "public"."gamification_private_challenge_instances" (
  "id"                   uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"     uuid                     NOT NULL,
  "definition_id"        text                     NOT NULL,
  "definition_version"   integer                  NOT NULL,
  "allowed_source_types" text[]                   NOT NULL DEFAULT '{}'::text[],
  "target"               integer                  NOT NULL,
  "unit"                 text                     NOT NULL,
  "start_at"             timestamp with time zone NOT NULL,
  "end_at"               timestamp with time zone NOT NULL,
  "timezone_basis"       text                     NOT NULL DEFAULT 'account'::text,
  "timezone_name"        text                     NOT NULL,
  "rule_payload"         jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "state"                text                     NOT NULL,
  "progress"             integer                  NOT NULL DEFAULT 0,
  "frozen_at"            timestamp with time zone,
  "last_operation_id"    uuid,
  "projection_revision"  bigint                   NOT NULL DEFAULT 1,
  "sync_revision"        bigint                   NOT NULL DEFAULT 1,
  "created_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"           timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_private_challenge_instances_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_private_challenge_instances_progress_check" CHECK ((progress >= 0)),
  CONSTRAINT "gamification_private_challenge_instances_projection_revision_ch" CHECK ((projection_revision >= 0)),
  CONSTRAINT "gamification_private_challenge_instances_state_check"
    CHECK ((state = ANY (ARRAY['available'::text, 'active'::text, 'completed'::text, 'left'::text, 'expired'::text]))),
  CONSTRAINT "gamification_private_challenge_instances_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_private_challenge_instances_target_check" CHECK ((target > 0)),
  CONSTRAINT "gamification_private_challenge_instances_timezone_basis_check" CHECK ((timezone_basis = 'account'::text)),
  CONSTRAINT "gamification_private_challenge_instances_window_check" CHECK ((end_at > start_at))
);

ALTER TABLE "public"."gamification_private_challenge_instances"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_private_challenge_instances" FROM "anon";

CREATE OR REPLACE FUNCTION private.apply_gamification_household_challenge_command (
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
  v_instance_id uuid := private.gamification_uuid(p_command ->> 'instanceId', 'instanceId');
  v_instance record;
  v_new_instance_id uuid;
  v_response jsonb;
begin
  perform private.finalize_due_gamification_challenges(now());

  select instance.id, instance.household_id, instance.definition_id,
         instance.definition_version, instance.allowed_source_types,
         instance.target, instance.unit, instance.start_at, instance.end_at,
         instance.timezone_basis, instance.timezone_name, instance.rule_payload,
         instance.state, instance.progress
    into v_instance
  from public.gamification_household_challenge_instances as instance
  where instance.id = v_instance_id
  for update;
  if not found then
    raise exception using errcode = '02000', message = 'gamification_challenge_not_found';
  end if;
  if not private.is_household_admin(v_instance.household_id) then
    raise exception using errcode = '42501', message = 'gamification_household_admin_required';
  end if;

  if v_kind = 'household_challenge.activate' then
    if v_instance.state <> 'available' then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_household_challenge_instances as instance
    set state = 'active',
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
  elsif v_kind = 'household_challenge.cancel' then
    if v_instance.state not in ('active', 'completed') then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_household_challenge_instances as instance
    set state = 'cancelled',
        frozen_at = now(),
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
  elsif v_kind = 'household_challenge.reset' then
    if v_instance.state not in ('active', 'completed') or v_instance.end_at <= now() then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_household_challenge_instances as instance
    set state = 'cancelled',
        frozen_at = now(),
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
    insert into public.gamification_household_challenge_instances (
      household_id, definition_id, definition_version, allowed_source_types,
      target, unit, start_at, end_at, timezone_basis, timezone_name,
      rule_payload, state, progress, last_operation_id
    ) values (
      v_instance.household_id, v_instance.definition_id, v_instance.definition_version,
      v_instance.allowed_source_types, v_instance.target, v_instance.unit,
      now(), v_instance.end_at, v_instance.timezone_basis, v_instance.timezone_name,
      v_instance.rule_payload, 'available', 0, p_operation_id
    )
    returning id into v_new_instance_id;
  else
    raise exception using errcode = '0A000', message = 'gamification_command_handler_not_registered';
  end if;

  v_response := jsonb_build_object(
    'kind', v_kind,
    'instanceId', v_instance_id::text,
    'newInstanceId', v_new_instance_id::text
  );
  return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
end;
$function$;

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
      -- Available Household-Challenge-Instances je Household (Task 15.1).
      perform private.ensure_gamification_household_challenge_instances(v_household_id);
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
    -- Available Private-Challenge-Instances je Account (Task 15.1).
    perform private.ensure_gamification_private_challenge_instances(p_actor_account_id);
  else
    update public.gamification_personal_intervals as interval_row
    set ended_at = v_effective_at
    where interval_row.owner_account_id = p_actor_account_id
      and interval_row.ended_at is null;
    -- Personal Opt-out: aktive Private Challenges werden left und
    -- eingefroren (Requirement 11.19); completed bleiben abgeschlossen.
    update public.gamification_private_challenge_instances as instance
    set state = 'left',
        frozen_at = v_effective_at,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.owner_account_id = p_actor_account_id
      and instance.state = 'active';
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

CREATE OR REPLACE FUNCTION private.apply_gamification_private_challenge_command (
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
  v_instance_id uuid := private.gamification_uuid(p_command ->> 'instanceId', 'instanceId');
  v_instance record;
  v_new_instance_id uuid;
  v_response jsonb;
begin
  perform private.finalize_due_gamification_challenges(now());

  select instance.id, instance.definition_id, instance.definition_version,
         instance.allowed_source_types, instance.target, instance.unit,
         instance.start_at, instance.end_at, instance.timezone_basis,
         instance.timezone_name, instance.rule_payload, instance.state,
         instance.progress
    into v_instance
  from public.gamification_private_challenge_instances as instance
  where instance.id = v_instance_id
    and instance.owner_account_id = p_actor_account_id
  for update;
  if not found then
    raise exception using errcode = '02000', message = 'gamification_challenge_not_found';
  end if;

  if v_kind = 'private_challenge.start' then
    if v_instance.state <> 'available' then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_private_challenge_instances as instance
    set state = 'active',
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
  elsif v_kind = 'private_challenge.leave' then
    if v_instance.state not in ('active', 'completed') then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_private_challenge_instances as instance
    set state = 'left',
        frozen_at = now(),
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
  elsif v_kind = 'private_challenge.reset' then
    if v_instance.state not in ('active', 'completed') or v_instance.end_at <= now() then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_private_challenge_instances as instance
    set state = 'left',
        frozen_at = now(),
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
    -- Die neue available Instance kopiert die Regel mit neuem Start (Req. 11.23/24).
    insert into public.gamification_private_challenge_instances (
      owner_account_id, definition_id, definition_version, allowed_source_types,
      target, unit, start_at, end_at, timezone_basis, timezone_name,
      rule_payload, state, progress, last_operation_id
    ) values (
      p_actor_account_id, v_instance.definition_id, v_instance.definition_version,
      v_instance.allowed_source_types, v_instance.target, v_instance.unit,
      now(), v_instance.end_at, v_instance.timezone_basis, v_instance.timezone_name,
      v_instance.rule_payload, 'available', 0, p_operation_id
    )
    returning id into v_new_instance_id;
  else
    raise exception using errcode = '0A000', message = 'gamification_command_handler_not_registered';
  end if;

  v_response := jsonb_build_object(
    'kind', v_kind,
    'instanceId', v_instance_id::text,
    'newInstanceId', v_new_instance_id::text
  );
  return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
end;
$function$;

CREATE OR REPLACE FUNCTION private.apply_gamification_projection (
  p_scope_type           text,
  p_scope_id             uuid,
  p_source_type          text,
  p_source_completion_id uuid,
  p_evidence_id          uuid,
  p_source_revision      bigint,
  p_result_state         text
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_projection_error text;
  v_response jsonb;
begin
  -- This nested block is the projection savepoint. Source state and source
  -- operations are written by the caller before this block is entered.
  begin
    -- Personal projections (Task 13.1): Contributions, XP and Achievements
    -- fold inside the same savepoint; a fold failure only marks the Evidence
    -- projection_pending via the exception path below.
    perform private.fold_gamification_personal_projection(
      p_scope_type,
      p_scope_id,
      p_source_type,
      p_source_completion_id,
      p_evidence_id,
      p_result_state
    );

    -- Household projections (Tasks 15.1/15.2): opaker Event-Spiegel,
    -- Wochenaggregate und Household Challenges im selben Savepoint.
    if p_scope_type = 'household' then
      perform private.fold_gamification_household_progress(p_scope_id);
      perform private.fold_gamification_household_challenges(p_scope_id);
    end if;

    if p_scope_type = 'household' then
      update public.gamification_household_evidence as evidence
      set projection_state = 'projection_confirmed',
          source_revision = p_source_revision
      where evidence.id = p_evidence_id;

      insert into public.gamification_projection_jobs (
        household_evidence_id,
        status,
        attempts,
        last_error
      ) values (p_evidence_id, 'completed', 1, null)
      on conflict (household_evidence_id) do update
        set status = 'completed',
            attempts = greatest(public.gamification_projection_jobs.attempts, 1),
            last_error = null,
            updated_at = now();
    else
      update public.gamification_private_evidence as evidence
      set projection_state = 'projection_confirmed',
          source_revision = p_source_revision
      where evidence.id = p_evidence_id;

      insert into public.gamification_projection_jobs (
        private_evidence_id,
        status,
        attempts,
        last_error
      ) values (p_evidence_id, 'completed', 1, null)
      on conflict (private_evidence_id) do update
        set status = 'completed',
            attempts = greatest(public.gamification_projection_jobs.attempts, 1),
            last_error = null,
            updated_at = now();
    end if;

    v_response := jsonb_build_object(
      'logicalSourceKey', p_scope_type || ':' || p_scope_id::text || ':'
        || p_source_type || ':' || p_source_completion_id::text,
      'sourceRevision', p_source_revision,
      'state', p_result_state,
      'projectionState', 'projection_confirmed'
    );
    return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
  exception when others then
    v_projection_error := sqlerrm;

    -- The exception block starts a new subtransaction after the projection
    -- savepoint rollback. Only the recoverable marker and retry job remain.
    if p_scope_type = 'household' then
      update public.gamification_household_evidence as evidence
      set projection_state = 'projection_pending',
          source_revision = p_source_revision
      where evidence.id = p_evidence_id;

      insert into public.gamification_projection_jobs (
        household_evidence_id,
        status,
        attempts,
        last_error
      ) values (p_evidence_id, 'pending', 1, v_projection_error)
      on conflict (household_evidence_id) do update
        set status = 'pending',
            attempts = public.gamification_projection_jobs.attempts + 1,
            last_error = excluded.last_error,
            updated_at = now();
    else
      update public.gamification_private_evidence as evidence
      set projection_state = 'projection_pending',
          source_revision = p_source_revision
      where evidence.id = p_evidence_id;

      insert into public.gamification_projection_jobs (
        private_evidence_id,
        status,
        attempts,
        last_error
      ) values (p_evidence_id, 'pending', 1, v_projection_error)
      on conflict (private_evidence_id) do update
        set status = 'pending',
            attempts = public.gamification_projection_jobs.attempts + 1,
            last_error = excluded.last_error,
            updated_at = now();
    end if;

    v_response := jsonb_build_object(
      'logicalSourceKey', p_scope_type || ':' || p_scope_id::text || ':'
        || p_source_type || ':' || p_source_completion_id::text,
      'sourceRevision', p_source_revision,
      'state', p_result_state,
      'projectionState', 'projection_pending',
      'reason', v_projection_error
    );
    return jsonb_build_object('resultCode', 'projection_pending', 'response', v_response);
  end;
end;
$function$;

CREATE OR REPLACE FUNCTION private.ensure_gamification_household_challenge_instances (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  insert into public.gamification_household_challenge_instances (
    household_id, definition_id, definition_version, allowed_source_types,
    target, unit, start_at, end_at, timezone_basis, timezone_name,
    rule_payload, state, progress
  )
  select
    p_household_id,
    definition.definition_id,
    definition.definition_version,
    definition.allowed_source_types,
    definition.target,
    definition.unit,
    definition.start_at,
    definition.end_at,
    definition.timezone_basis,
    coalesce((
      select timezone_version.timezone_name
      from public.gamification_household_timezone_versions as timezone_version
      where timezone_version.household_id = p_household_id
      order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
      limit 1
    ), 'UTC'),
    definition.rule_payload,
    'available',
    0
  from public.gamification_household_challenge_definitions as definition
  where definition.effective_at <= now()
  on conflict (household_id, definition_id, definition_version)
    where state = 'available'
  do nothing;
end;
$function$;

CREATE OR REPLACE FUNCTION private.ensure_gamification_private_challenge_instances (
  p_actor uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  insert into public.gamification_private_challenge_instances (
    owner_account_id, definition_id, definition_version, allowed_source_types,
    target, unit, start_at, end_at, timezone_basis, timezone_name,
    rule_payload, state, progress
  )
  select
    p_actor,
    definition.definition_id,
    definition.definition_version,
    definition.allowed_source_types,
    definition.target,
    definition.unit,
    definition.start_at,
    definition.end_at,
    definition.timezone_basis,
    coalesce((
      select timezone_version.timezone_name
      from public.gamification_account_timezone_versions as timezone_version
      where timezone_version.owner_account_id = p_actor
      order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
      limit 1
    ), 'UTC'),
    definition.rule_payload,
    'available',
    0
  from public.gamification_private_challenge_definitions as definition
  where definition.effective_at <= now()
  on conflict (owner_account_id, definition_id, definition_version)
    where state = 'available'
  do nothing;
end;
$function$;

CREATE OR REPLACE FUNCTION private.finalize_due_gamification_challenges (
  p_now timestamp with time zone
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  update public.gamification_private_challenge_instances as instance
  set state = case when instance.state = 'completed' then 'completed' else 'expired' end,
      frozen_at = instance.end_at,
      projection_revision = instance.projection_revision + 1,
      updated_at = p_now
  where instance.state in ('active', 'completed')
    and instance.end_at <= p_now
    and instance.frozen_at is null
    and (instance.state <> 'completed' or instance.progress < instance.target);

  update public.gamification_private_challenge_instances as instance
  set frozen_at = instance.end_at,
      projection_revision = instance.projection_revision + 1,
      updated_at = p_now
  where instance.state = 'completed'
    and instance.progress >= instance.target
    and instance.end_at <= p_now
    and instance.frozen_at is null;

  update public.gamification_household_challenge_instances as instance
  set state = case when instance.state = 'completed' then 'completed' else 'expired' end,
      frozen_at = instance.end_at,
      projection_revision = instance.projection_revision + 1,
      updated_at = p_now
  where instance.state in ('active', 'completed')
    and instance.end_at <= p_now
    and instance.frozen_at is null
    and (instance.state <> 'completed' or instance.progress < instance.target);

  update public.gamification_household_challenge_instances as instance
  set frozen_at = instance.end_at,
      projection_revision = instance.projection_revision + 1,
      updated_at = p_now
  where instance.state = 'completed'
    and instance.progress >= instance.target
    and instance.end_at <= p_now
    and instance.frozen_at is null;
end;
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
begin
  perform private.finalize_due_gamification_challenges(now());

  for v_instance in
    select instance.id, instance.household_id, instance.definition_id,
           instance.definition_version, instance.allowed_source_types,
           instance.target, instance.unit, instance.start_at, instance.end_at,
           instance.state, instance.progress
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

    select count(*) into v_progress
    from public.gamification_household_challenge_inputs as input
    where input.instance_id = v_instance.id
      and input.state = 'active';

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
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION private.fold_gamification_household_progress (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_tz text;
  v_week record;
begin
  -- Event-Spiegel: neue aktive Outcomes aufnehmen, Reversals markieren.
  insert into public.gamification_household_outcome_events (
    household_id, event_id, source_type, occurred_at, domain_day, state
  )
  select
    outcome.scope_id,
    outcome.id,
    outcome.source_type,
    outcome.occurred_at,
    outcome.domain_day,
    outcome.state
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = 'household'
    and outcome.scope_id = p_household_id
    and outcome.state = 'active'
  on conflict (household_id, event_id) do update
    set state = excluded.state;

  update public.gamification_household_outcome_events as event
  set state = 'reversed'
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = 'household'
    and outcome.scope_id = p_household_id
    and outcome.state = 'reversed'
    and event.household_id = outcome.scope_id
    and event.event_id = outcome.id
    and event.state <> 'reversed';

  -- Wirksame Household-Zeitzone (letzte Version); ohne sie keine Wochen.
  select timezone_version.timezone_name into v_tz
  from public.gamification_household_timezone_versions as timezone_version
  where timezone_version.household_id = p_household_id
  order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
  limit 1;
  if v_tz is null then
    return;
  end if;

  -- Betroffene Wochen neu falten (Montag als Wochenstart).
  for v_week in
    select distinct (event.domain_day - (extract(isodow from event.domain_day)::int - 1))::date as week_start
    from public.gamification_household_outcome_events as event
    where event.household_id = p_household_id
    union
    select (current_date - (extract(isodow from current_date)::int - 1))::date as week_start
  loop
    insert into public.gamification_household_progress_weeks (
      household_id,
      week_start,
      cooking_session_count,
      shopping_run_count,
      meal_plan_count,
      inventory_consume_count,
      recipe_contribution_count,
      active_days,
      projection_revision
    )
    select
      p_household_id,
      v_week.week_start,
      count(*) filter (where event.source_type = 'cooking_session_completed' and event.state = 'active'),
      count(*) filter (where event.source_type = 'shopping_run_completed' and event.state = 'active'),
      count(*) filter (where event.source_type = 'meal_plan_completed' and event.state = 'active'),
      count(*) filter (where event.source_type = 'inventory_consumed' and event.state = 'active'),
      count(*) filter (where event.source_type = 'recipe_contributed' and event.state = 'active'),
      count(distinct event.domain_day) filter (where event.state = 'active'),
      1
    from public.gamification_household_outcome_events as event
    where event.household_id = p_household_id
      and event.domain_day >= v_week.week_start
      and event.domain_day < v_week.week_start + 7
    on conflict (household_id, week_start) do update
      set cooking_session_count = excluded.cooking_session_count,
          shopping_run_count = excluded.shopping_run_count,
          meal_plan_count = excluded.meal_plan_count,
          inventory_consume_count = excluded.inventory_consume_count,
          recipe_contribution_count = excluded.recipe_contribution_count,
          active_days = excluded.active_days,
          projection_revision = case
            when (
              public.gamification_household_progress_weeks.cooking_session_count,
              public.gamification_household_progress_weeks.shopping_run_count,
              public.gamification_household_progress_weeks.meal_plan_count,
              public.gamification_household_progress_weeks.inventory_consume_count,
              public.gamification_household_progress_weeks.recipe_contribution_count,
              public.gamification_household_progress_weeks.active_days
            ) is distinct from (
              excluded.cooking_session_count,
              excluded.shopping_run_count,
              excluded.meal_plan_count,
              excluded.inventory_consume_count,
              excluded.recipe_contribution_count,
              excluded.active_days
            )
              then public.gamification_household_progress_weeks.projection_revision + 1
            else public.gamification_household_progress_weeks.projection_revision
          end,
          updated_at = now();
  end loop;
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

  -- Private-Challenge-Fold (Task 15.1): eigene erlaubte Quellen im Fenster,
  -- Reversal/Restoration nur vor dem Instance-Ende.
  perform private.fold_gamification_private_challenges(v_actor);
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
           instance.state, instance.progress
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

CREATE OR REPLACE FUNCTION public.apply_gamification_command (
  p_operation_id uuid,
  p_command      jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_actor_account_id uuid := (select auth.uid());
  v_normalized_command jsonb;
  v_payload_digest text;
  v_kind text;
  v_lock_key text;
  v_stored_digest text;
  v_stored_result_code text;
  v_stored_response jsonb;
  v_result jsonb;
  v_result_code text;
  v_response jsonb;
begin
  if v_actor_account_id is null then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;
  if p_operation_id is null then
    raise exception using errcode = '22023', message = 'invalid_payload: operation_id fehlt';
  end if;

  v_normalized_command := private.normalize_gamification_command(p_command);
  v_payload_digest := private.gamification_payload_digest(v_normalized_command);
  v_kind := v_normalized_command ->> 'kind';
  v_lock_key := case
    when v_kind like 'personal_participation.%'
      then 'gamification:participation:personal:' || v_actor_account_id::text
    when v_kind like 'household_participation.%'
      then 'gamification:participation:household:' || v_actor_account_id::text || ':'
        || (v_normalized_command ->> 'householdId')
    when v_kind like 'source_outcome.%'
      then 'gamification:source:' || (v_normalized_command ->> 'scopeType') || ':'
        || (v_normalized_command ->> 'scopeId') || ':'
        || (v_normalized_command ->> 'sourceType') || ':'
        || (v_normalized_command ->> 'sourceCompletionId')
    else 'gamification:command:' || v_actor_account_id::text || ':' || v_kind
  end;
  perform pg_advisory_xact_lock(pg_catalog.hashtextextended(v_lock_key, 701));

  -- The command ledger is read before any domain handler can mutate state.
  select results.payload_digest, results.result_code, results.result_payload
    into v_stored_digest, v_stored_result_code, v_stored_response
  from public.gamification_command_results as results
  where results.actor_account_id = v_actor_account_id
    and results.operation_id = p_operation_id
  for update;
  if found then
    if v_stored_digest <> v_payload_digest then
      raise exception using errcode = '23505', message = 'operation_payload_mismatch';
    end if;
    return jsonb_build_object(
      'operationId', p_operation_id::text,
      'payloadDigest', v_stored_digest,
      'resultCode', v_stored_result_code,
      'response', v_stored_response
    );
  end if;

  if v_kind like 'personal_participation.%' or v_kind like 'household_participation.%' then
    v_result := private.apply_gamification_participation_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command
    );
  elsif v_kind like 'source_outcome.%' then
    v_result := private.apply_gamification_source_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command,
      v_payload_digest
    );
  elsif v_kind like 'private_challenge.%' then
    v_result := private.apply_gamification_private_challenge_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command
    );
  elsif v_kind like 'household_challenge.%' then
    v_result := private.apply_gamification_household_challenge_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command
    );
  else
    raise exception using errcode = '0A000', message = 'gamification_command_handler_not_registered';
  end if;

  v_result_code := v_result ->> 'resultCode';
  if v_result_code is null or v_result_code not in ('accepted', 'noop', 'projection_pending') then
    raise exception using errcode = '22023', message = 'gamification_result_code_invalid';
  end if;
  v_response := v_result -> 'response';
  insert into public.gamification_command_results (
    actor_account_id,
    operation_id,
    command_kind,
    payload_digest,
    normalized_command,
    result_payload,
    result_code
  ) values (
    v_actor_account_id,
    p_operation_id,
    v_kind,
    v_payload_digest,
    v_normalized_command,
    v_response,
    v_result_code
  );

  return jsonb_build_object(
    'operationId', p_operation_id::text,
    'payloadDigest', v_payload_digest,
    'resultCode', v_result_code,
    'response', v_response
  );
end;
$function$;

ALTER TABLE "public"."gamification_household_challenge_inputs"
  ADD CONSTRAINT "gamification_household_challenge_inputs_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_challenge_instances"
  ADD CONSTRAINT "gamification_household_challenge_instances_definition_fk" FOREIGN KEY (definition_id, definition_version)
    REFERENCES public.gamification_household_challenge_definitions(definition_id, definition_version);

ALTER TABLE "public"."gamification_household_challenge_instances"
  ADD CONSTRAINT "gamification_household_challenge_instances_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_challenge_inputs"
  ADD CONSTRAINT "gamification_household_challenge_inputs_instance_id_fkey" FOREIGN KEY (instance_id) REFERENCES public.gamification_household_challenge_instances(id)
    ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_outcome_events"
  ADD CONSTRAINT "gamification_household_outcome_events_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_progress_weeks"
  ADD CONSTRAINT "gamification_household_progress_weeks_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_private_challenge_inputs"
  ADD CONSTRAINT "gamification_private_challenge_inputs_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_private_challenge_inputs"
  ADD CONSTRAINT "gamification_private_challenge_inputs_source_outcome_id_fkey" FOREIGN KEY (source_outcome_id) REFERENCES public.gamification_source_outcomes(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_private_challenge_instances"
  ADD CONSTRAINT "gamification_private_challenge_instances_definition_fk" FOREIGN KEY (definition_id, definition_version)
    REFERENCES public.gamification_private_challenge_definitions(definition_id, definition_version);

ALTER TABLE "public"."gamification_private_challenge_instances"
  ADD CONSTRAINT "gamification_private_challenge_instances_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_private_challenge_inputs"
  ADD CONSTRAINT "gamification_private_challenge_inputs_instance_id_fkey" FOREIGN KEY (instance_id) REFERENCES public.gamification_private_challenge_instances(id) ON DELETE CASCADE;

CREATE VIEW "public"."gamification_household_challenge_inputs_v" WITH (security_invoker=true) AS  SELECT id,
    instance_id,
    household_id,
    event_id,
    state,
    projection_revision,
    sync_revision,
    created_at,
    updated_at
   FROM public.gamification_household_challenge_inputs;

REVOKE ALL ON TABLE "public"."gamification_household_challenge_inputs_v" FROM "anon";

CREATE VIEW "public"."gamification_household_outcome_events_v" WITH (security_invoker=true) AS  SELECT id,
    household_id,
    event_id,
    source_type,
    occurred_at,
    domain_day,
    state,
    sync_revision
   FROM public.gamification_household_outcome_events;

REVOKE ALL ON TABLE "public"."gamification_household_outcome_events_v" FROM "anon";

CREATE UNIQUE INDEX gamification_household_challenge_available_unique ON public.gamification_household_challenge_instances
  USING btree (household_id, definition_id, definition_version)
  WHERE (state = 'available'::text);

CREATE INDEX gamification_household_challenge_inputs_cursor_idx ON public.gamification_household_challenge_inputs USING btree (household_id, projection_revision, id);

CREATE INDEX gamification_household_challenge_instances_cursor_idx ON public.gamification_household_challenge_instances USING btree (household_id, projection_revision, id);

CREATE INDEX gamification_household_outcome_events_cursor_idx ON public.gamification_household_outcome_events USING btree (household_id, sync_revision, id);

CREATE INDEX gamification_household_outcome_events_week_idx ON public.gamification_household_outcome_events USING btree (household_id, domain_day);

CREATE INDEX gamification_household_progress_weeks_cursor_idx ON public.gamification_household_progress_weeks USING btree (household_id, projection_revision, id);

CREATE UNIQUE INDEX gamification_private_challenge_available_unique ON public.gamification_private_challenge_instances
  USING btree (owner_account_id, definition_id, definition_version)
  WHERE (state = 'available'::text);

CREATE INDEX gamification_private_challenge_inputs_cursor_idx ON public.gamification_private_challenge_inputs USING btree (owner_account_id, projection_revision, id);

CREATE INDEX gamification_private_challenge_instances_cursor_idx ON public.gamification_private_challenge_instances USING btree (owner_account_id, projection_revision, id);

CREATE POLICY "gamification_household_challenge_inputs_participant_read" ON "public"."gamification_household_challenge_inputs"
  FOR SELECT
  TO "authenticated"
  USING ((( SELECT private.is_household_member(gamification_household_challenge_inputs.household_id) AS is_household_member) AND (EXISTS ( SELECT 1
   FROM public.gamification_household_participation participation
  WHERE
    ((participation.owner_account_id = ( SELECT auth.uid() AS uid)) AND (participation.household_id = gamification_household_challenge_inputs.household_id) AND (participation.state
    = 'enabled'::text))))));

CREATE POLICY "gamification_household_challenge_instances_participant_read" ON "public"."gamification_household_challenge_instances"
  FOR SELECT
  TO "authenticated"
  USING ((( SELECT private.is_household_member(gamification_household_challenge_instances.household_id) AS is_household_member) AND (EXISTS ( SELECT 1
   FROM public.gamification_household_participation participation
  WHERE
    ((participation.owner_account_id = ( SELECT auth.uid() AS uid)) AND (participation.household_id = gamification_household_challenge_instances.household_id) AND
    (participation.state = 'enabled'::text))))));

CREATE POLICY "gamification_household_outcome_events_participant_read" ON "public"."gamification_household_outcome_events"
  FOR SELECT
  TO "authenticated"
  USING ((( SELECT private.is_household_member(gamification_household_outcome_events.household_id) AS is_household_member) AND (EXISTS ( SELECT 1
   FROM public.gamification_household_participation participation
  WHERE
    ((participation.owner_account_id = ( SELECT auth.uid() AS uid)) AND (participation.household_id = gamification_household_outcome_events.household_id) AND (participation.state =
    'enabled'::text))))));

CREATE POLICY "gamification_household_progress_weeks_participant_read" ON "public"."gamification_household_progress_weeks"
  FOR SELECT
  TO "authenticated"
  USING ((( SELECT private.is_household_member(gamification_household_progress_weeks.household_id) AS is_household_member) AND (EXISTS ( SELECT 1
   FROM public.gamification_household_participation participation
  WHERE
    ((participation.owner_account_id = ( SELECT auth.uid() AS uid)) AND (participation.household_id = gamification_household_progress_weeks.household_id) AND (participation.state =
    'enabled'::text))))));

CREATE POLICY "gamification_private_challenge_inputs_own_read" ON "public"."gamification_private_challenge_inputs"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_private_challenge_instances_own_read" ON "public"."gamification_private_challenge_instances"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."gamification_household_challenge_inputs";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."gamification_household_challenge_instances";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."gamification_household_outcome_events";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."gamification_household_progress_weeks";

REVOKE ALL ON FUNCTION "private"."apply_gamification_household_challenge_command"(uuid, uuid, jsonb) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."apply_gamification_private_challenge_command"(uuid, uuid, jsonb) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."ensure_gamification_household_challenge_instances"(uuid) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."ensure_gamification_private_challenge_instances"(uuid) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."finalize_due_gamification_challenges"(timestamp WITH time zone) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."fold_gamification_household_challenges"(uuid) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."fold_gamification_household_progress"(uuid) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."fold_gamification_private_challenges"(uuid) FROM PUBLIC;

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_challenge_inputs" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_challenge_instances" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_challenge_instances" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_challenge_instances" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_outcome_events" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_progress_weeks" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_progress_weeks" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_progress_weeks" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_private_challenge_inputs" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_private_challenge_inputs" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_private_challenge_inputs" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_private_challenge_instances" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_private_challenge_instances" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_private_challenge_instances" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_challenge_inputs_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_challenge_inputs_v" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_household_challenge_inputs_v" FROM "service_role";

GRANT SELECT ON TABLE "public"."gamification_household_challenge_inputs_v" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_outcome_events_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_outcome_events_v" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_household_outcome_events_v" FROM "service_role";

GRANT SELECT ON TABLE "public"."gamification_household_outcome_events_v" TO "service_role";

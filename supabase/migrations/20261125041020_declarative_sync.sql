SET local check_function_bodies = off;

ALTER TABLE "public"."transactions"
  DROP CONSTRAINT "transactions_consume_provenance_complete";

CREATE TABLE "public"."cooking_sessions" (
  "id"                uuid                     NOT NULL,
  "household_id"      uuid                     NOT NULL,
  "recipe_id"         uuid                     NOT NULL,
  "actor_account_id"  uuid,
  "state"             text                     NOT NULL,
  "started_at"        timestamp with time zone NOT NULL,
  "completed_at"      timestamp with time zone NOT NULL,
  "domain_day"        date                     NOT NULL,
  "source_revision"   bigint                   NOT NULL DEFAULT 0,
  "last_operation_id" uuid,
  "evidence_id"       uuid,
  "sync_revision"     bigint                   NOT NULL DEFAULT 1,
  "created_at"        timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"        timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "cooking_sessions_pkey" PRIMARY KEY (id),
  CONSTRAINT "cooking_sessions_source_revision_check" CHECK ((source_revision >= 0)),
  CONSTRAINT "cooking_sessions_state_check" CHECK ((state = ANY (ARRAY['completed'::text, 'reopened'::text]))),
  CONSTRAINT "cooking_sessions_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "cooking_sessions_time_order_check" CHECK ((completed_at >= started_at))
);

ALTER TABLE "public"."cooking_sessions"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."cooking_sessions" FROM "anon";

CREATE TABLE "public"."recipe_publications" (
  "id"                      uuid                     NOT NULL,
  "recipe_id"               uuid                     NOT NULL,
  "household_id"            uuid                     NOT NULL,
  "actor_account_id"        uuid,
  "source_type"             text                     NOT NULL DEFAULT 'recipe_contributed'::text,
  "completion_operation_id" uuid                     NOT NULL,
  "last_operation_id"       uuid                     NOT NULL,
  "state"                   text                     NOT NULL,
  "snapshot"                jsonb                    NOT NULL,
  "payload_digest"          text                     NOT NULL,
  "logical_source_key"      text                     GENERATED ALWAYS AS (((('household:'::text || (household_id)::text) || ':recipe_contributed:'::text) || (id)::text)) STORED,
  "source_revision"         bigint                   NOT NULL DEFAULT 0,
  "occurred_at"             timestamp with time zone NOT NULL,
  "domain_day"              date                     NOT NULL,
  "timezone_revision"       bigint                   NOT NULL DEFAULT 1,
  "created_at"              timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"              timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"           bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "recipe_publications_completion_operation_unique" UNIQUE (household_id, completion_operation_id),
  CONSTRAINT "recipe_publications_logical_source_key_unique" UNIQUE (logical_source_key),
  CONSTRAINT "recipe_publications_payload_digest_check" CHECK ((payload_digest ~ '^sha256:[0-9a-f]{64}$'::text)),
  CONSTRAINT "recipe_publications_pkey" PRIMARY KEY (id),
  CONSTRAINT "recipe_publications_snapshot_check" CHECK ((jsonb_typeof(snapshot) = 'object'::text)),
  CONSTRAINT "recipe_publications_source_revision_check" CHECK ((source_revision >= 0)),
  CONSTRAINT "recipe_publications_source_type_check" CHECK ((source_type = 'recipe_contributed'::text)),
  CONSTRAINT "recipe_publications_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'reversed'::text]))),
  CONSTRAINT "recipe_publications_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "recipe_publications_timezone_revision_check" CHECK ((timezone_revision > 0))
);

ALTER TABLE "public"."recipe_publications"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."recipe_publications" FROM "anon";

CREATE TABLE "public"."shopping_runs" (
  "id"                      uuid                     NOT NULL,
  "household_id"            uuid                     NOT NULL,
  "actor_account_id"        uuid,
  "source_type"             text                     NOT NULL DEFAULT 'shopping_run_completed'::text,
  "completion_operation_id" uuid                     NOT NULL,
  "last_operation_id"       uuid                     NOT NULL,
  "state"                   text                     NOT NULL,
  "transfer_leg_ids"        uuid[]                   NOT NULL,
  "inventory_item_ids"      uuid[]                   NOT NULL,
  "transfer_leg_count"      integer                  NOT NULL,
  "inventory_item_count"    integer                  NOT NULL,
  "source_revision"         bigint                   NOT NULL DEFAULT 0,
  "occurred_at"             timestamp with time zone NOT NULL,
  "domain_day"              date                     NOT NULL,
  "created_at"              timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"              timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"           bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "shopping_runs_completion_operation_unique" UNIQUE (household_id, completion_operation_id),
  CONSTRAINT "shopping_runs_inventory_count_check" CHECK ((inventory_item_count > 0)),
  CONSTRAINT "shopping_runs_inventory_ids_check" CHECK ((cardinality(inventory_item_ids) = inventory_item_count)),
  CONSTRAINT "shopping_runs_matching_transfer_counts_check" CHECK ((transfer_leg_count = inventory_item_count)),
  CONSTRAINT "shopping_runs_nonempty_transfer_check" CHECK (((cardinality(transfer_leg_ids) > 0) AND (cardinality(inventory_item_ids) > 0))),
  CONSTRAINT "shopping_runs_pkey" PRIMARY KEY (id),
  CONSTRAINT "shopping_runs_source_revision_check" CHECK ((source_revision >= 0)),
  CONSTRAINT "shopping_runs_source_type_check" CHECK ((source_type = 'shopping_run_completed'::text)),
  CONSTRAINT "shopping_runs_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'reversed'::text]))),
  CONSTRAINT "shopping_runs_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "shopping_runs_transfer_count_check" CHECK ((transfer_leg_count > 0)),
  CONSTRAINT "shopping_runs_transfer_ids_check" CHECK ((cardinality(transfer_leg_ids) = transfer_leg_count))
);

ALTER TABLE "public"."shopping_runs"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."shopping_runs" FROM "anon";

CREATE OR REPLACE FUNCTION private.recipe_publication_snapshot_is_complete (
  p_snapshot     jsonb,
  p_recipe_id    uuid,
  p_household_id uuid
)
  RETURNS boolean
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
declare
  v_component jsonb;
  v_item jsonb;
  v_step jsonb;
  v_component_id text;
  v_item_count integer;
begin
  if p_snapshot is null or jsonb_typeof(p_snapshot) <> 'object'
     or p_snapshot ->> 'recipeId' is distinct from p_recipe_id::text
     or p_snapshot ->> 'householdId' is distinct from p_household_id::text
     or nullif(trim(p_snapshot ->> 'title'), '') is null
     or coalesce((p_snapshot ->> 'templateCopyUnchanged')::boolean, false) then
    return false;
  end if;
  if jsonb_typeof(p_snapshot -> 'components') <> 'array'
     or jsonb_typeof(p_snapshot -> 'items') <> 'array'
     or jsonb_typeof(p_snapshot -> 'steps') <> 'array'
     or jsonb_array_length(p_snapshot -> 'components') = 0
     or jsonb_array_length(p_snapshot -> 'items') = 0
     or jsonb_array_length(p_snapshot -> 'steps') = 0 then
    return false;
  end if;

  if (select count(*) from jsonb_array_elements(p_snapshot -> 'components'))
     <> (select count(distinct value ->> 'id') from jsonb_array_elements(p_snapshot -> 'components')) then
    return false;
  end if;
  if (select count(*) from jsonb_array_elements(p_snapshot -> 'items'))
     <> (select count(distinct value ->> 'id') from jsonb_array_elements(p_snapshot -> 'items')) then
    return false;
  end if;
  if (select count(*) from jsonb_array_elements(p_snapshot -> 'steps'))
     <> (select count(distinct value ->> 'id') from jsonb_array_elements(p_snapshot -> 'steps')) then
    return false;
  end if;

  for v_component in select value from jsonb_array_elements(p_snapshot -> 'components') loop
    if jsonb_typeof(v_component -> 'id') <> 'string'
       or nullif(trim(v_component ->> 'id'), '') is null
       or nullif(trim(v_component ->> 'name'), '') is null then
      return false;
    end if;
    v_component_id := v_component ->> 'id';
    select count(*) into v_item_count
    from jsonb_array_elements(p_snapshot -> 'items') as item(value)
    where item.value ->> 'componentId' = v_component_id;
    if v_item_count = 0 then
      return false;
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(p_snapshot -> 'items') loop
    if jsonb_typeof(v_item -> 'id') <> 'string'
       or jsonb_typeof(v_item -> 'componentId') <> 'string'
       or not exists (
         select 1 from jsonb_array_elements(p_snapshot -> 'components') as component(value)
         where component.value ->> 'id' = v_item ->> 'componentId'
       )
       or jsonb_typeof(v_item -> 'quantity') <> 'number'
       or (v_item ->> 'quantity')::numeric <= 0
       or nullif(trim(v_item ->> 'unit'), '') is null
       or num_nonnulls(nullif(trim(v_item ->> 'productId'), ''), nullif(trim(v_item ->> 'subComponentId'), '')) <> 1 then
      return false;
    end if;
  end loop;

  for v_step in select value from jsonb_array_elements(p_snapshot -> 'steps') loop
    if jsonb_typeof(v_step -> 'id') <> 'string'
       or nullif(trim(v_step ->> 'id'), '') is null
       or nullif(trim(v_step ->> 'text'), '') is null then
      return false;
    end if;
  end loop;

  return true;
exception
  when invalid_text_representation or numeric_value_out_of_range then
    return false;
end;
$function$;

CREATE OR REPLACE FUNCTION public.apply_shopping_run (
  p_operation_id       uuid,
  p_household_id       uuid,
  p_shopping_run_id    uuid,
  p_action             text,
  p_occurred_at        timestamp with time zone,
  p_domain_day         date,
  p_timezone_revision  bigint,
  p_transfer_leg_ids   uuid[],
  p_inventory_item_ids uuid[],
  p_payload            jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_actor_account_id uuid := (select auth.uid());
  v_source_action text;
  v_command jsonb;
  v_normalized_command jsonb;
  v_payload_digest text;
  v_stored_digest text;
  v_stored_result_code text;
  v_stored_response jsonb;
  v_existing_state text;
  v_existing_revision bigint;
  v_existing_transfer_leg_ids uuid[];
  v_existing_inventory_item_ids uuid[];
  v_next_revision bigint;
  v_result jsonb;
begin
  if v_actor_account_id is null then
    raise exception using errcode = '42501', message = 'shopping_run_auth_required';
  end if;
  if p_operation_id is null or p_shopping_run_id is null then
    raise exception using errcode = '22023', message = 'invalid_payload: Shopping Run ID fehlt';
  end if;
  if p_action is null or p_action not in ('complete', 'reverse', 'restore') then
    raise exception using errcode = '22023', message = 'invalid_payload: Shopping Run Action ist ungueltig';
  end if;
  if p_timezone_revision is null or p_timezone_revision < 1 then
    raise exception using errcode = '22023', message = 'invalid_payload: Timezone Revision ist ungueltig';
  end if;
  if p_transfer_leg_ids is null or p_inventory_item_ids is null
     or cardinality(p_transfer_leg_ids) < 1
     or cardinality(p_inventory_item_ids) < 1
     or cardinality(p_transfer_leg_ids) <> cardinality(p_inventory_item_ids) then
    raise exception using errcode = '22023', message = 'invalid_payload: Shopping Run braucht einen nichtleeren atomaren Transfer';
  end if;
  if (select count(*) from pg_catalog.unnest(p_transfer_leg_ids) as transfer_leg(id))
       <> (select count(distinct transfer_leg.id) from pg_catalog.unnest(p_transfer_leg_ids) as transfer_leg(id))
     or (select count(*) from pg_catalog.unnest(p_inventory_item_ids) as inventory_item(id))
       <> (select count(distinct inventory_item.id) from pg_catalog.unnest(p_inventory_item_ids) as inventory_item(id)) then
    raise exception using errcode = '22023', message = 'invalid_payload: Transfer-IDs duerfen nicht doppelt vorkommen';
  end if;
  if jsonb_typeof(p_payload) <> 'object'
     or p_payload ->> 'shoppingRunId' is distinct from p_shopping_run_id::text
     or p_payload -> 'transferLegIds' is distinct from to_jsonb(p_transfer_leg_ids)
     or p_payload -> 'inventoryItemIds' is distinct from to_jsonb(p_inventory_item_ids) then
    raise exception using errcode = '22023', message = 'shopping_run_evidence_mismatch';
  end if;
  if not exists (
    select 1
    from public.household_members as member
    where member.household_id = p_household_id
      and member.user_id = v_actor_account_id
  ) then
    raise exception using errcode = '42501', message = 'shopping_run_membership_required';
  end if;

  v_source_action := p_action;
  v_command := jsonb_build_object(
    'kind', 'source_outcome.' || v_source_action,
    'scopeType', 'household',
    'scopeId', p_household_id::text,
    'sourceType', 'shopping_run_completed',
    'sourceCompletionId', p_shopping_run_id::text,
    'occurredAt', to_char(p_occurred_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'domainDay', p_domain_day::text,
    'timezoneRevision', p_timezone_revision,
    'payload', p_payload
  );
  v_normalized_command := private.normalize_gamification_command(v_command);
  v_payload_digest := private.gamification_payload_digest(v_normalized_command);
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'gamification:source:household:' || p_household_id::text
        || ':shopping_run_completed:' || p_shopping_run_id::text,
      701
    )
  );

  select result.payload_digest, result.result_code, result.result_payload
    into v_stored_digest, v_stored_result_code, v_stored_response
  from public.gamification_command_results as result
  where result.actor_account_id = v_actor_account_id
    and result.operation_id = p_operation_id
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

  select run.state,
         run.source_revision,
         run.transfer_leg_ids,
         run.inventory_item_ids
    into v_existing_state,
         v_existing_revision,
         v_existing_transfer_leg_ids,
         v_existing_inventory_item_ids
  from public.shopping_runs as run
  where run.id = p_shopping_run_id
    and run.household_id = p_household_id
  for update;

  if p_action = 'complete' then
    if v_existing_state is not null then
      raise exception using errcode = '22023', message = 'shopping_run_invalid_transition';
    end if;
  elsif p_action = 'reverse' then
    if v_existing_state is distinct from 'active' then
      raise exception using errcode = '22023', message = 'shopping_run_invalid_transition';
    end if;
  elsif p_action = 'restore' then
    if v_existing_state is distinct from 'reversed' then
      raise exception using errcode = '22023', message = 'shopping_run_invalid_transition';
    end if;
  end if;

  if v_existing_state is not null
     and (v_existing_transfer_leg_ids is distinct from p_transfer_leg_ids
       or v_existing_inventory_item_ids is distinct from p_inventory_item_ids) then
    raise exception using errcode = '22023', message = 'shopping_run_evidence_mismatch';
  end if;

  v_next_revision := coalesce(v_existing_revision, 0) + 1;
  if v_existing_state is null then
    insert into public.shopping_runs (
      id, household_id, actor_account_id, source_type,
      completion_operation_id, last_operation_id, state,
      transfer_leg_ids, inventory_item_ids, transfer_leg_count,
      inventory_item_count, source_revision, occurred_at, domain_day
    ) values (
      p_shopping_run_id, p_household_id, v_actor_account_id, 'shopping_run_completed',
      p_operation_id, p_operation_id, 'active',
      p_transfer_leg_ids, p_inventory_item_ids, cardinality(p_transfer_leg_ids),
      cardinality(p_inventory_item_ids), v_next_revision, p_occurred_at, p_domain_day
    );
  else
    update public.shopping_runs
       set actor_account_id = v_actor_account_id,
           last_operation_id = p_operation_id,
           state = case when p_action = 'reverse' then 'reversed' else 'active' end,
           source_revision = v_next_revision,
           occurred_at = p_occurred_at,
           domain_day = p_domain_day
     where id = p_shopping_run_id
       and household_id = p_household_id;
  end if;

  -- Source Evidence is durable before the generic projection fold. The shared
  -- handler may return projection_pending without losing this Source commit.
  insert into public.gamification_household_evidence (
    id, household_id, actor_account_id, source_type,
    source_definition_version, source_completion_id, operation_id,
    action, occurred_at, domain_day, payload, timezone_revision
  ) values (
    p_operation_id, p_household_id, v_actor_account_id, 'shopping_run_completed',
    1, p_shopping_run_id, p_operation_id, p_action,
    p_occurred_at, p_domain_day, p_payload, p_timezone_revision
  );

  v_result := public.apply_gamification_command(p_operation_id, v_command);
  return v_result;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."apply_shopping_run"(uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, uuid[], uuid[], jsonb) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.complete_cooking_session (
  p_operation_id       uuid,
  p_household_id       uuid,
  p_cooking_session_id uuid,
  p_recipe_id          uuid,
  p_action             text,
  p_evidence_id        uuid,
  p_started_at         timestamp with time zone,
  p_completed_at       timestamp with time zone,
  p_domain_day         date,
  p_timezone_revision  bigint,
  p_payload            jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_actor_account_id uuid := (select auth.uid());
  v_source_action text;
  v_command jsonb;
  v_normalized_command jsonb;
  v_payload_digest text;
  v_expected_payload jsonb;
  v_lock_key text;
  v_stored_digest text;
  v_stored_result_code text;
  v_stored_response jsonb;
  v_existing_state text;
  v_existing_revision bigint;
  v_existing_recipe_id uuid;
  v_existing_started_at timestamptz;
  v_existing_completed_at timestamptz;
  v_existing_domain_day date;
  v_next_revision bigint;
  v_result jsonb;
  v_result_code text;
  v_result_response jsonb;
  v_evidence_row_id uuid;
begin
  if v_actor_account_id is null then
    raise exception using errcode = '42501', message = 'cooking_session_auth_required';
  end if;
  if p_operation_id = p_evidence_id then
    raise exception using errcode = '22023', message = 'invalid_payload: Operation ID und Evidence ID müssen verschieden sein';
  end if;
  if p_action is null or p_action not in ('complete', 'reopen', 'recomplete') then
    raise exception using errcode = '22023', message = 'invalid_payload: Cooking Session Action ist ungueltig';
  end if;
  if p_timezone_revision is null or p_timezone_revision < 1 then
    raise exception using errcode = '22023', message = 'invalid_payload: Timezone Revision ist ungueltig';
  end if;
  if jsonb_typeof(p_payload) <> 'object' then
    raise exception using errcode = '22023', message = 'invalid_payload: Cooking Session Payload muss ein Objekt sein';
  end if;
  if not exists (
    select 1
    from public.household_members as member
    where member.household_id = p_household_id
      and member.user_id = v_actor_account_id
  ) then
    raise exception using errcode = '42501', message = 'cooking_session_membership_required';
  end if;
  if not exists (
    select 1
    from public.recipes as recipe
    where recipe.id = p_recipe_id
      and recipe.household_id = p_household_id
      and recipe.deleted_at is null
  ) then
    raise exception using errcode = '22023', message = 'invalid_payload: Recipe gehoert nicht zum Household';
  end if;
  if p_completed_at < p_started_at then
    raise exception using errcode = '22023', message = 'invalid_payload: Abschlusszeitpunkt liegt vor dem Start';
  end if;

  v_source_action := case p_action
    when 'complete' then 'complete'
    when 'reopen' then 'reverse'
    when 'recomplete' then 'restore'
  end;
  v_expected_payload := jsonb_build_object(
    'evidenceId', p_evidence_id::text,
    'cookingSessionId', p_cooking_session_id::text,
    'householdId', p_household_id::text,
    'recipeId', p_recipe_id::text,
    'startedAt', to_char(p_started_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'completedAt', to_char(p_completed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'domainDay', p_domain_day::text,
    'timezoneRevision', p_timezone_revision,
    'sourceType', 'cooking_session_completed'
  );
  if p_payload is distinct from v_expected_payload then
    raise exception using errcode = '22023', message = 'cooking_session_evidence_mismatch';
  end if;

  v_command := jsonb_build_object(
    'kind', 'source_outcome.' || v_source_action,
    'scopeType', 'household',
    'scopeId', p_household_id::text,
    'sourceType', 'cooking_session_completed',
    'sourceCompletionId', p_cooking_session_id::text,
    'occurredAt', to_char(p_completed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'domainDay', p_domain_day::text,
    'timezoneRevision', p_timezone_revision,
    'payload', p_payload
  );
  v_normalized_command := private.normalize_gamification_command(v_command);
  v_payload_digest := private.gamification_payload_digest(v_normalized_command);
  v_lock_key := 'gamification:source:household:' || p_household_id::text
    || ':cooking_session_completed:' || p_cooking_session_id::text;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_lock_key, 701)
  );

  select result.payload_digest, result.result_code, result.result_payload
    into v_stored_digest, v_stored_result_code, v_stored_response
  from public.gamification_command_results as result
  where result.actor_account_id = v_actor_account_id
    and result.operation_id = p_operation_id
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

  select session.state,
         session.source_revision,
         session.recipe_id,
         session.started_at,
         session.completed_at,
         session.domain_day
    into v_existing_state,
         v_existing_revision,
         v_existing_recipe_id,
         v_existing_started_at,
         v_existing_completed_at,
         v_existing_domain_day
  from public.cooking_sessions as session
  where session.id = p_cooking_session_id
    and session.household_id = p_household_id
  for update;

  if v_existing_state is not null
     and (
       v_existing_recipe_id <> p_recipe_id
       or v_existing_started_at <> p_started_at
       or v_existing_completed_at <> p_completed_at
       or v_existing_domain_day <> p_domain_day
     ) then
    raise exception using errcode = '22023', message = 'cooking_session_evidence_mismatch';
  end if;

  if p_action = 'complete' and v_existing_state = 'completed' then
    v_next_revision := v_existing_revision;
  elsif p_action = 'reopen' and v_existing_state = 'reopened' then
    v_next_revision := v_existing_revision;
  elsif p_action = 'recomplete' and v_existing_state = 'completed' then
    v_next_revision := v_existing_revision;
  else
    v_next_revision := coalesce(v_existing_revision, 0) + 1;
    if p_action = 'complete' and v_existing_state is not null then
      raise exception using errcode = '22023', message = 'gamification_invalid_source_transition';
    end if;
    if p_action = 'reopen' and v_existing_state is distinct from 'completed' then
      raise exception using errcode = '22023', message = 'gamification_invalid_source_transition';
    end if;
    if p_action = 'recomplete' and v_existing_state is distinct from 'reopened' then
      raise exception using errcode = '22023', message = 'gamification_invalid_source_transition';
    end if;
  end if;

  v_evidence_row_id := case
    when p_action = 'complete' and v_existing_state is null then p_evidence_id
    else p_operation_id
  end;

  -- Durable Source Evidence is written before the generic Source command.
  insert into public.gamification_household_evidence (
    id,
    household_id,
    actor_account_id,
    source_type,
    source_definition_version,
    source_completion_id,
    operation_id,
    action,
    occurred_at,
    domain_day,
    payload,
    timezone_revision
  ) values (
    v_evidence_row_id,
    p_household_id,
    v_actor_account_id,
    'cooking_session_completed',
    1,
    p_cooking_session_id,
    p_operation_id,
    v_source_action,
    p_completed_at,
    p_domain_day,
    p_payload,
    p_timezone_revision
  );

  if v_existing_state is null then
    insert into public.cooking_sessions (
      id, household_id, recipe_id, actor_account_id, state,
      started_at, completed_at, domain_day, source_revision,
      last_operation_id, evidence_id
    ) values (
      p_cooking_session_id, p_household_id, p_recipe_id, v_actor_account_id, 'completed',
      p_started_at, p_completed_at, p_domain_day, v_next_revision,
      p_operation_id, p_evidence_id
    );
  else
    update public.cooking_sessions
    set state = case when p_action = 'reopen' then 'reopened' else 'completed' end,
        actor_account_id = v_actor_account_id,
        source_revision = v_next_revision,
        last_operation_id = p_operation_id,
        evidence_id = v_evidence_row_id,
        updated_at = now()
    where id = p_cooking_session_id
      and household_id = p_household_id;
  end if;

  if (p_action = 'complete' and v_existing_state = 'completed')
     or (p_action = 'reopen' and v_existing_state = 'reopened')
     or (p_action = 'recomplete' and v_existing_state = 'completed') then
    update public.gamification_household_evidence
    set projection_state = 'projection_confirmed',
        source_revision = v_next_revision
    where household_id = p_household_id
      and operation_id = p_operation_id;
    v_result_code := 'noop';
    v_result_response := jsonb_build_object(
      'logicalSourceKey', 'household:' || p_household_id::text
        || ':cooking_session_completed:' || p_cooking_session_id::text,
      'sourceRevision', v_next_revision,
      'state', case when v_existing_state = 'reopened' then 'reversed' else 'active' end,
      'projectionState', 'projection_confirmed'
    );
    insert into public.gamification_command_results (
      actor_account_id, operation_id, command_kind, payload_digest,
      normalized_command, result_payload, result_code
    ) values (
      v_actor_account_id, p_operation_id, v_normalized_command ->> 'kind', v_payload_digest,
      v_normalized_command, v_result_response, v_result_code
    );
    return jsonb_build_object(
      'operationId', p_operation_id::text,
      'payloadDigest', v_payload_digest,
      'resultCode', v_result_code,
      'response', v_result_response
    );
  end if;

  v_result := public.apply_gamification_command(p_operation_id, v_command);
  return v_result;
end;
$function$;

REVOKE ALL
  ON FUNCTION "public"."complete_cooking_session"(uuid, uuid, uuid, uuid, text, uuid, timestamp WITH time zone, timestamp WITH time zone, date, bigint, jsonb)
  FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.publish_recipe (
  p_operation_id      uuid,
  p_household_id      uuid,
  p_publication_id    uuid,
  p_recipe_id         uuid,
  p_action            text,
  p_occurred_at       timestamp with time zone,
  p_domain_day        date,
  p_timezone_revision bigint,
  p_payload           jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_actor_account_id uuid := (select auth.uid());
  v_source_action text;
  v_command jsonb;
  v_normalized_command jsonb;
  v_payload_digest text;
  v_stored_digest text;
  v_stored_result_code text;
  v_stored_response jsonb;
  v_existing_state text;
  v_existing_snapshot jsonb;
  v_existing_revision bigint;
  v_next_revision bigint;
  v_result jsonb;
  v_response jsonb;
begin
  if v_actor_account_id is null then
    raise exception using errcode = '42501', message = 'recipe_publication_auth_required';
  end if;
  if p_operation_id is null or p_publication_id is null or p_recipe_id is null then
    raise exception using errcode = '22023', message = 'invalid_payload: Recipe Publication ID fehlt';
  end if;
  if p_action is null or p_action not in ('publish', 'withdraw', 'republish') then
    raise exception using errcode = '22023', message = 'invalid_payload: Recipe Publication Action ist ungueltig';
  end if;
  if p_timezone_revision is null or p_timezone_revision < 1 then
    raise exception using errcode = '22023', message = 'invalid_payload: Timezone Revision ist ungueltig';
  end if;
  if not exists (
    select 1 from public.household_members member
    where member.household_id = p_household_id and member.user_id = v_actor_account_id
  ) then
    raise exception using errcode = '42501', message = 'recipe_publication_membership_required';
  end if;
  if not exists (
    select 1 from public.recipes recipe
    where recipe.id = p_recipe_id
      and recipe.household_id = p_household_id
      and recipe.deleted_at is null
  ) then
    raise exception using errcode = '22023', message = 'invalid_payload: Recipe gehoert nicht zum Household';
  end if;
  if jsonb_typeof(p_payload) <> 'object'
     or p_payload ->> 'publicationId' is distinct from p_publication_id::text
     or p_payload ->> 'recipeId' is distinct from p_recipe_id::text
     or p_payload ->> 'householdId' is distinct from p_household_id::text
     or jsonb_typeof(p_payload -> 'snapshot') <> 'object'
     or not private.recipe_publication_snapshot_is_complete(
       p_payload -> 'snapshot', p_recipe_id, p_household_id
     ) then
    raise exception using errcode = '22023', message = 'recipe_publication_evidence_mismatch';
  end if;

  v_source_action := case p_action when 'publish' then 'complete' when 'withdraw' then 'reverse' else 'restore' end;
  v_command := jsonb_build_object(
    'kind', 'source_outcome.' || v_source_action,
    'scopeType', 'household',
    'scopeId', p_household_id::text,
    'sourceType', 'recipe_contributed',
    'sourceCompletionId', p_publication_id::text,
    'occurredAt', to_char(p_occurred_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'domainDay', p_domain_day::text,
    'timezoneRevision', p_timezone_revision,
    'payload', p_payload
  );
  v_normalized_command := private.normalize_gamification_command(v_command);
  v_payload_digest := private.gamification_payload_digest(v_normalized_command);

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'gamification:source:household:' || p_household_id::text
        || ':recipe_contributed:' || p_publication_id::text,
      701
    )
  );

  select result.payload_digest, result.result_code, result.result_payload
    into v_stored_digest, v_stored_result_code, v_stored_response
  from public.gamification_command_results result
  where result.actor_account_id = v_actor_account_id
    and result.operation_id = p_operation_id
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

  select publication.state, publication.snapshot, publication.source_revision
    into v_existing_state, v_existing_snapshot, v_existing_revision
  from public.recipe_publications publication
  where publication.id = p_publication_id
    and publication.household_id = p_household_id
  for update;

  if p_action = 'publish' and v_existing_state is not null then
    if v_existing_snapshot is distinct from (p_payload -> 'snapshot') then
      raise exception using errcode = '22023', message = 'recipe_publication_evidence_mismatch';
    end if;
    if v_existing_state = 'active' then
      return jsonb_build_object(
        'operationId', p_operation_id::text,
        'payloadDigest', v_payload_digest,
        'resultCode', 'noop',
        'response', jsonb_build_object(
          'logicalSourceKey', 'household:' || p_household_id::text || ':recipe_contributed:' || p_publication_id::text,
          'sourceRevision', v_existing_revision,
          'state', 'active',
          'projectionState', 'projection_confirmed'
        )
      );
    end if;
    raise exception using errcode = '22023', message = 'recipe_publication_invalid_transition';
  end if;
  if p_action = 'withdraw' and v_existing_state is distinct from 'active' then
    raise exception using errcode = '22023', message = 'recipe_publication_invalid_transition';
  end if;
  if p_action = 'republish' and v_existing_state is distinct from 'reversed' then
    raise exception using errcode = '22023', message = 'recipe_publication_invalid_transition';
  end if;

  v_next_revision := coalesce(v_existing_revision, 0) + 1;
  if v_existing_state is null then
    insert into public.recipe_publications (
      id, recipe_id, household_id, actor_account_id, source_type,
      completion_operation_id, last_operation_id, state, snapshot,
      payload_digest, source_revision, occurred_at, domain_day, timezone_revision
    ) values (
      p_publication_id, p_recipe_id, p_household_id, v_actor_account_id,
      'recipe_contributed', p_operation_id, p_operation_id, 'active',
      p_payload -> 'snapshot', v_payload_digest, v_next_revision,
      p_occurred_at, p_domain_day, p_timezone_revision
    );
  else
    update public.recipe_publications
       set actor_account_id = v_actor_account_id,
           last_operation_id = p_operation_id,
           state = case when p_action = 'withdraw' then 'reversed' else 'active' end,
           payload_digest = v_payload_digest,
           source_revision = v_next_revision,
           occurred_at = p_occurred_at,
           domain_day = p_domain_day,
           timezone_revision = p_timezone_revision,
           updated_at = now()
     where id = p_publication_id and household_id = p_household_id;
  end if;

  insert into public.gamification_household_evidence (
    id, household_id, actor_account_id, source_type,
    source_definition_version, source_completion_id, operation_id,
    action, occurred_at, domain_day, payload, timezone_revision
  ) values (
    p_operation_id, p_household_id, v_actor_account_id, 'recipe_contributed',
    1, p_publication_id, p_operation_id, v_source_action,
    p_occurred_at, p_domain_day, p_payload, p_timezone_revision
  );

  v_result := public.apply_gamification_command(p_operation_id, v_command);
  return v_result;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."publish_recipe"(uuid, uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, jsonb) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.restore_inventory_consume_transaction (
  p_operation_id         uuid,
  p_transaction_id       uuid,
  p_reversal_of          uuid,
  p_consume_operation_id uuid,
  p_item_id              uuid,
  p_household_id         uuid,
  p_created_at           timestamp with time zone
)
  RETURNS uuid
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  original_transaction public.transactions%rowtype;
  undo_transaction public.transactions%rowtype;
  current_item public.fridge_items%rowtype;
  existing_transaction public.transactions%rowtype;
  result_quantity bigint;
begin
  if (select auth.uid()) is null then
    raise exception 'Nicht angemeldet';
  end if;
  if p_operation_id is null
    or p_transaction_id is null
    or p_reversal_of is null
    or p_consume_operation_id is null
    or p_item_id is null
    or p_household_id is null
    or p_created_at is null
    or p_operation_id = p_consume_operation_id then
    raise exception 'Consume-Redo-Payload ist unvollstaendig oder ungueltig';
  end if;

  select * into existing_transaction
  from public.transactions
  where household_id = p_household_id and operation_id = p_operation_id;
  if found then
    if existing_transaction.id is distinct from p_transaction_id
      or existing_transaction.reversal_of is distinct from p_reversal_of
      or existing_transaction.fridge_item_id is distinct from p_item_id
      or existing_transaction.type is distinct from 'out'
      or existing_transaction.reason is distinct from 'consume'
      or existing_transaction.consume_operation_id is distinct from p_consume_operation_id
      or existing_transaction.consume_action is distinct from 'redo' then
      raise exception 'Consume-Redo-Operation % passt nicht zum vorhandenen Ledger', p_operation_id;
    end if;
    return p_item_id;
  end if;

  select * into original_transaction
  from public.transactions
  where household_id = p_household_id
    and fridge_item_id = p_item_id
    and consume_operation_id = p_consume_operation_id
    and consume_action = 'consume'
  for update;
  if not found then
    raise exception 'Consume-Ursprung wurde nicht gefunden';
  end if;

  select * into undo_transaction
  from public.transactions
  where id = p_reversal_of
    and household_id = p_household_id
    and fridge_item_id = p_item_id
    and reversal_of = original_transaction.id
    and consume_operation_id = p_consume_operation_id
    and consume_action = 'undo'
  for update;
  if not found then
    raise exception 'Consume-Redo benötigt das bestätigte Consume-Undo';
  end if;
  if undo_transaction.consume_action is distinct from 'undo'
    or undo_transaction.type is distinct from 'in'
    or undo_transaction.quantity is distinct from original_transaction.quantity then
    raise exception 'Consume-Redo benötigt ein unverändertes Consume-Undo';
  end if;
  if exists (
    select 1
    from public.transactions
    where household_id = p_household_id
      and consume_operation_id = p_consume_operation_id
      and consume_action = 'redo'
  ) then
    raise exception 'Consume Operation % wurde bereits erneut verbraucht', p_consume_operation_id;
  end if;

  select * into current_item
  from public.fridge_items
  where id = p_item_id and household_id = p_household_id
  for update;
  if not found
    or current_item.deleted_at is not null
    or current_item.quantity < original_transaction.quantity then
    raise exception 'Der Bestand erlaubt den exakten Consume-Redo nicht';
  end if;
  if exists (select 1 from public.transactions where id = p_transaction_id) then
    raise exception 'Ledger-ID % ist bereits vergeben', p_transaction_id;
  end if;

  result_quantity := current_item.quantity - original_transaction.quantity;
  update public.fridge_items
  set quantity = result_quantity,
      deleted_at = case when result_quantity = 0 then now() else null end
  where id = p_item_id;

  insert into public.transactions (
    id, operation_id, reversal_of, consume_operation_id, consume_action,
    household_id, fridge_item_id, product_id, actor, type, quantity,
    location_id, reason, previous_expiry_date, notes, undone, created_at
  )
  values (
    p_transaction_id, p_operation_id, p_reversal_of, p_consume_operation_id,
    'redo', p_household_id, p_item_id,
    coalesce(original_transaction.product_id, current_item.product_id),
    (select auth.uid()), 'out', original_transaction.quantity,
    coalesce(current_item.location_id, original_transaction.location_id),
    'consume', null, '[Redo] Erneuter Verbrauch', false, p_created_at
  );

  return current_item.id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.reverse_inventory_consume_transaction (
  p_operation_id            uuid,
  p_reversal_transaction_id uuid,
  p_reversal_of             uuid,
  p_consume_operation_id    uuid,
  p_item_id                 uuid,
  p_household_id            uuid,
  p_created_at              timestamp with time zone
)
  RETURNS uuid
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  original_transaction public.transactions%rowtype;
  current_item public.fridge_items%rowtype;
  existing_transaction public.transactions%rowtype;
  result_quantity bigint;
begin
  if (select auth.uid()) is null then
    raise exception 'Nicht angemeldet';
  end if;
  if p_operation_id is null
    or p_reversal_transaction_id is null
    or p_reversal_of is null
    or p_consume_operation_id is null
    or p_item_id is null
    or p_household_id is null
    or p_created_at is null
    or p_operation_id = p_consume_operation_id then
    raise exception 'Consume-Undo-Payload ist unvollstaendig oder ungueltig';
  end if;

  select * into original_transaction
  from public.transactions
  where id = p_reversal_of and household_id = p_household_id
  for update;
  if not found
    or original_transaction.fridge_item_id is distinct from p_item_id
    or original_transaction.type is distinct from 'out'
    or original_transaction.reason is distinct from 'consume'
    or original_transaction.consume_operation_id is distinct from p_consume_operation_id
    or original_transaction.consume_action is distinct from 'consume'
    or original_transaction.quantity <= 0 then
    raise exception 'Consume-Ursprung ist unvollstaendig oder nicht umkehrbar';
  end if;

  select * into current_item
  from public.fridge_items
  where id = p_item_id and household_id = p_household_id
  for update;
  if not found then
    raise exception 'Bestand nicht gefunden oder keine Berechtigung';
  end if;

  select * into existing_transaction
  from public.transactions
  where household_id = p_household_id and operation_id = p_operation_id;
  if found then
    if existing_transaction.id is distinct from p_reversal_transaction_id
      or existing_transaction.reversal_of is distinct from p_reversal_of
      or existing_transaction.type is distinct from 'in'
      or existing_transaction.quantity is distinct from original_transaction.quantity
      or existing_transaction.consume_operation_id is distinct from p_consume_operation_id
      or existing_transaction.consume_action is distinct from 'undo' then
      raise exception 'Consume-Undo-Operation % passt nicht zum vorhandenen Ledger', p_operation_id;
    end if;
    return current_item.id;
  end if;

  if exists (
    select 1
    from public.transactions
    where household_id = p_household_id
      and consume_operation_id = p_consume_operation_id
      and consume_action = 'undo'
  ) then
    raise exception 'Consume Operation % wurde bereits rückgängig gemacht', p_consume_operation_id;
  end if;
  if exists (select 1 from public.transactions where id = p_reversal_transaction_id) then
    raise exception 'Ledger-ID % ist bereits vergeben', p_reversal_transaction_id;
  end if;

  if current_item.deleted_at is not null
    and (
      current_item.quantity <> 0
      or original_transaction.sync_sequence is null
      or exists (
        select 1
        from public.transactions later_transaction
        where later_transaction.household_id = p_household_id
          and later_transaction.fridge_item_id = p_item_id
          and later_transaction.sync_sequence > original_transaction.sync_sequence
      )
    ) then
    raise exception 'Consume-Undo ist nach einer zwischenzeitlichen Bestandsänderung nicht sicher';
  end if;

  result_quantity := case
    when current_item.deleted_at is not null then original_transaction.quantity
    else current_item.quantity + original_transaction.quantity
  end;

  update public.fridge_items
  set quantity = result_quantity, deleted_at = null
  where id = p_item_id;

  insert into public.transactions (
    id, operation_id, reversal_of, consume_operation_id, consume_action,
    household_id, fridge_item_id, product_id, actor, type, quantity,
    location_id, reason, previous_expiry_date, notes, undone, created_at
  )
  values (
    p_reversal_transaction_id, p_operation_id, p_reversal_of,
    p_consume_operation_id, 'undo', p_household_id, p_item_id,
    coalesce(original_transaction.product_id, current_item.product_id),
    (select auth.uid()), 'in', original_transaction.quantity,
    coalesce(current_item.location_id, original_transaction.location_id),
    null, null, '[Undone] Gegenbuchung', false, p_created_at
  );

  return current_item.id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.save_private_meal_log (
  p_operation_id      uuid,
  p_meal_log_id       uuid,
  p_action            text,
  p_occurred_at       timestamp with time zone,
  p_domain_day        date,
  p_timezone_revision bigint,
  p_logged_on         date,
  p_entries           jsonb
)
  RETURNS TABLE (
    owner_account_id   uuid,
    meal_log_id        uuid,
    state              text,
    logged_on          date,
    saved_at           timestamp with time zone,
    domain_day         date,
    save_revision      bigint,
    source_state       text,
    source_type        text,
    command_kind       text,
    source_occurred_at timestamp with time zone,
    source_domain_day  date,
    logical_source_key text,
    operation_id       uuid,
    entry_ids          jsonb,
    updated_at         timestamp with time zone
  )
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  uid uuid := (select auth.uid());
  normalized_entries jsonb := coalesce(p_entries, '[]'::jsonb);
  request_payload jsonb;
  existing_operation public.private_meal_log_operations%rowtype;
  meal_log public.private_meal_logs%rowtype;
  previous_deleted_at timestamptz;
  resulting_entry_ids jsonb;
  result_logged_on date;
  total_position_count integer;
  total_active_position_count integer;
  existing_meal_log boolean;
  entry_count integer;
  unique_entry_count integer;
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Nicht angemeldet';
  end if;

  if p_operation_id is null
    or p_meal_log_id is null
    or p_action is null
    or p_occurred_at is null
    or p_domain_day is null
    or p_timezone_revision is null
    or p_timezone_revision < 1 then
    raise exception using
      errcode = '22023',
      message = 'Private-Meal-Log-Payload ist unvollständig';
  end if;

  if p_action not in ('save', 'delete', 'restore') then
    raise exception using
      errcode = '22023',
      message = 'Private-Meal-Log-Aktion ist nicht erlaubt';
  end if;

  if jsonb_typeof(normalized_entries) <> 'array' then
    raise exception using
      errcode = '22023',
      message = 'Food Entries müssen als Array übertragen werden';
  end if;

  if p_action = 'save' then
    if p_logged_on is null or jsonb_array_length(normalized_entries) = 0 then
      raise exception using
        errcode = '22023',
        message = 'Ein Whole-Log-Save benötigt mindestens eine aktive Position';
    end if;

    select count(*)::integer,
           count(distinct item->>'id')::integer
      into entry_count, unique_entry_count
      from jsonb_array_elements(normalized_entries) as entries(item);

    if entry_count <> unique_entry_count then
      raise exception using
        errcode = '22023',
        message = 'Ein Meal Log darf keine Food-Entry-ID doppelt enthalten';
    end if;

    if exists (
      select 1
        from jsonb_array_elements(normalized_entries) as entries(item)
       where jsonb_typeof(item) <> 'object'
          or item->>'id' is null
          or item->>'logged_on' is null
          or item->>'logged_on' <> p_logged_on::text
          or item->>'meal_type' is null
          or item->>'name' is null
          or length(trim(item->>'name')) = 0
          or item->>'quantity' is null
          or item->>'child_profile_id' is not null
          or item->>'deleted_at' is not null
          or coalesce(item->>'active', 'true') = 'false'
          or item ? 'household_id'
          or (
            item ? 'meal_log_id'
            and item->>'meal_log_id' is distinct from p_meal_log_id::text
          )
      ) then
      raise exception using
        errcode = '22023',
        message = 'Whole-Log-Save enthält eine ungültige oder ausgeschlossene Position';
    end if;
  elsif jsonb_array_length(normalized_entries) <> 0 then
    raise exception using
      errcode = '22023',
      message = 'Delete und Restore benötigen keine Einzel-Entry-Aktion';
  end if;

  request_payload := jsonb_build_object(
    'operation_id', p_operation_id,
    'meal_log_id', p_meal_log_id,
    'action', p_action,
    'occurred_at', p_occurred_at,
    'domain_day', p_domain_day,
    'timezone_revision', p_timezone_revision,
    'logged_on', p_logged_on,
    'entries', normalized_entries
  );

  select * into existing_operation
    from public.private_meal_log_operations
   where actor_account_id = uid
     and operation_id = p_operation_id;

  if found then
    if existing_operation.request_payload is distinct from request_payload then
      raise exception using
        errcode = '22023',
        message = 'Private-Meal-Log-Operation passt nicht zum vorhandenen Ergebnis';
    end if;

    return query
    select existing_operation.actor_account_id,
           existing_operation.meal_log_id,
           existing_operation.result_state,
           existing_operation.result_logged_on,
           existing_operation.result_source_occurred_at,
           existing_operation.result_source_domain_day,
           existing_operation.result_save_revision,
           existing_operation.result_source_state,
           existing_operation.result_source_type,
           existing_operation.command_kind,
           existing_operation.result_source_occurred_at,
           existing_operation.result_source_domain_day,
           existing_operation.result_logical_source_key,
           existing_operation.operation_id,
           existing_operation.result_entry_ids,
           existing_operation.result_updated_at;
    return;
  end if;

  -- Dieser Lock deckt auch den ersten Save ab, bevor die Log-Zeile existiert.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('private_meal_log:' || p_meal_log_id::text, 0)
  );

  select * into meal_log
    from public.private_meal_logs
   where id = p_meal_log_id
   for update;

  existing_meal_log := found;

  if existing_meal_log and meal_log.owner_account_id is distinct from uid then
    raise exception using errcode = '42501', message = 'Private Meal Log gehört einem anderen Account';
  end if;

  if p_action = 'save' then
    if existing_meal_log and meal_log.state = 'deleted' then
      raise exception using
        errcode = '55000',
        message = 'Ein gelöschtes Meal Log muss zuerst restauriert werden';
    end if;

    if not existing_meal_log then
      insert into public.private_meal_logs (
        id, owner_account_id, state, occurred_at, domain_day,
        timezone_revision, source_revision
      )
      values (
        p_meal_log_id, uid, 'active', p_occurred_at, p_domain_day,
        p_timezone_revision, 1
      );
    else
      update public.food_entries
         set deleted_at = p_occurred_at
       where meal_log_id = p_meal_log_id
         and deleted_at is null
         and not exists (
           select 1
             from jsonb_array_elements(normalized_entries) as entries(item)
            where (entries.item->>'id')::uuid = public.food_entries.id
         );
    end if;

    if exists (
      select 1
        from public.food_entries food
        join jsonb_to_recordset(normalized_entries) as entries(id uuid)
          on entries.id = food.id
       where food.user_id is distinct from uid
          or food.meal_log_id is distinct from p_meal_log_id
      ) then
      raise exception using
        errcode = '22023',
        message = 'Food Entry gehört zu einem anderen Meal Log';
    end if;

    insert into public.food_entries (
      id, user_id, meal_log_id, child_profile_id, product_id, logged_on, logged_at,
      meal_type, quantity, unit, name, kcal, protein_g, carbs_g, fat_g, fiber_g
    )
    select entries.id,
           uid,
           p_meal_log_id,
           null,
           entries.product_id,
           coalesce(entries.logged_on, p_logged_on),
           coalesce(entries.logged_at, p_occurred_at),
           entries.meal_type,
           entries.quantity,
           coalesce(entries.unit, 'g'),
           entries.name,
           entries.kcal,
           entries.protein_g,
           entries.carbs_g,
           entries.fat_g,
           entries.fiber_g
      from jsonb_to_recordset(normalized_entries) as entries(
        id uuid,
        product_id uuid,
        logged_on date,
        logged_at timestamptz,
        meal_type text,
        quantity numeric,
        unit text,
        name text,
        kcal numeric,
        protein_g numeric,
        carbs_g numeric,
        fat_g numeric,
        fiber_g numeric
      )
    on conflict (id) do update
      set meal_log_id = excluded.meal_log_id,
          child_profile_id = null,
          product_id = excluded.product_id,
          logged_on = excluded.logged_on,
          logged_at = excluded.logged_at,
          meal_type = excluded.meal_type,
          quantity = excluded.quantity,
          unit = excluded.unit,
          name = excluded.name,
          kcal = excluded.kcal,
          protein_g = excluded.protein_g,
          carbs_g = excluded.carbs_g,
          fat_g = excluded.fat_g,
          fiber_g = excluded.fiber_g,
          deleted_at = null;
  elsif p_action = 'delete' then
    if not existing_meal_log or meal_log.state <> 'active' then
      raise exception using errcode = '55000', message = 'Nur ein aktives Meal Log kann gelöscht werden';
    end if;

    update public.food_entries
       set deleted_at = p_occurred_at
     where meal_log_id = p_meal_log_id
       and deleted_at is null;

    update public.private_meal_logs
       set state = 'deleted',
           deleted_at = p_occurred_at,
           source_revision = meal_log.source_revision + 1
     where id = p_meal_log_id;
  else
    if not existing_meal_log or meal_log.state <> 'deleted' then
      raise exception using errcode = '55000', message = 'Nur ein gelöschtes Meal Log kann restauriert werden';
    end if;

    previous_deleted_at := meal_log.deleted_at;
    if not exists (
      select 1
        from public.food_entries
       where meal_log_id = p_meal_log_id
         and deleted_at = previous_deleted_at
    ) then
      raise exception using
        errcode = '55000',
        message = 'Das gelöschte Meal Log enthält keine restaurierbare Position';
    end if;

    update public.private_meal_logs
       set state = 'active',
           deleted_at = null,
           source_revision = meal_log.source_revision + 1
     where id = p_meal_log_id;

    update public.food_entries
       set deleted_at = null
     where meal_log_id = p_meal_log_id
       and deleted_at = previous_deleted_at;
  end if;

  if p_action = 'save' and existing_meal_log then
    update public.private_meal_logs
       set source_revision = meal_log.source_revision + 1
     where id = p_meal_log_id;
  end if;

  select count(*)::integer,
         count(*) filter (where deleted_at is null)::integer,
         min(logged_on)
    into total_position_count, total_active_position_count, result_logged_on
    from public.food_entries
   where meal_log_id = p_meal_log_id;

  update public.private_meal_logs
     set position_count = total_position_count,
         active_position_count = total_active_position_count,
         last_operation_id = p_operation_id
   where id = p_meal_log_id;

  select * into meal_log
    from public.private_meal_logs
   where id = p_meal_log_id;

  select coalesce(jsonb_agg(food.id order by food.id), '[]'::jsonb)
    into resulting_entry_ids
    from public.food_entries food
   where food.meal_log_id = p_meal_log_id
     and food.deleted_at is null;

  insert into public.private_meal_log_operations (
    actor_account_id,
    operation_id,
    meal_log_id,
    action,
    command_kind,
    request_payload,
    occurred_at,
    domain_day,
    result_logged_on,
    result_state,
    result_save_revision,
    result_source_state,
    result_source_type,
    result_source_occurred_at,
    result_source_domain_day,
    result_logical_source_key,
    result_entry_ids,
    result_updated_at
  )
  values (
    uid,
    p_operation_id,
    meal_log.id,
    p_action,
    case
      when p_action = 'save' and not existing_meal_log then 'complete'
      when p_action = 'save' then 'edit'
      when p_action = 'delete' then 'reverse'
      else 'restore'
    end,
    request_payload,
    p_occurred_at,
    p_domain_day,
    result_logged_on,
    meal_log.state,
    meal_log.source_revision,
    case when meal_log.state = 'active' then 'active' else 'reversed' end,
    'private_meal_log_saved',
    meal_log.occurred_at,
    meal_log.domain_day,
    'account:' || uid::text || ':private_meal_log_saved:' || meal_log.id::text,
    resulting_entry_ids,
    meal_log.updated_at
  );

  return query
  select meal_log.owner_account_id,
         meal_log.id,
         meal_log.state,
         result_logged_on,
         meal_log.occurred_at,
         meal_log.domain_day,
         meal_log.source_revision,
         case when meal_log.state = 'active' then 'active' else 'reversed' end,
         'private_meal_log_saved',
         case
           when p_action = 'save' and not existing_meal_log then 'complete'
           when p_action = 'save' then 'edit'
           when p_action = 'delete' then 'reverse'
           else 'restore'
         end,
         meal_log.occurred_at,
         meal_log.domain_day,
         'account:' || uid::text || ':private_meal_log_saved:' || meal_log.id::text,
         p_operation_id,
         resulting_entry_ids,
         meal_log.updated_at;
end;
$function$;

CREATE OR REPLACE FUNCTION public.set_meal_plan_completion (
  p_operation_id    uuid,
  p_household_id    uuid,
  p_meal_plan_id    uuid,
  p_week_start_date date,
  p_action          text,
  p_occurred_at     timestamp with time zone
)
  RETURNS TABLE (
    household_id        uuid,
    meal_plan_id        uuid,
    week_start_date     date,
    completion_id       uuid,
    completion_state    text,
    completed_at        timestamp with time zone,
    completion_revision bigint,
    source_state        text,
    logical_source_key  text,
    source_type         text,
    operation_id        uuid,
    updated_at          timestamp with time zone
  )
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  uid uuid := (select auth.uid());
  normalized_action text;
  plan public.meal_plans%rowtype;
  existing_operation public.meal_plan_completion_operations%rowtype;
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Nicht angemeldet';
  end if;

  if p_operation_id is null
    or p_household_id is null
    or p_meal_plan_id is null
    or p_week_start_date is null
    or p_action is null
    or p_occurred_at is null then
    raise exception using
      errcode = '22023',
      message = 'Meal-Plan-Completion-Payload ist unvollstaendig';
  end if;

  normalized_action := case
    when p_action = 're-complete' then 'recomplete'
    else p_action
  end;

  if normalized_action not in ('complete', 'reopen', 'recomplete') then
    raise exception using
      errcode = '22023',
      message = 'Meal-Plan-Completion-Aktion ist nicht erlaubt';
  end if;

  -- Derselbe Actor kann dieselbe Operation parallel aus zwei Aufrufen senden.
  -- Dieser Lock macht den Ledger-Read und den ersten Insert idempotent.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(uid::text || ':' || p_operation_id::text, 701)
  );

  -- Ein Retry muss auch nach einer spaeteren Plan-Aenderung sein urspruengliches
  -- Ergebnis erhalten. Deshalb prueft das Ledger vor dem Plan-Lock.
  select * into existing_operation
  from public.meal_plan_completion_operations
  where actor_account_id = uid
    and operation_id = p_operation_id;

  if found then
    if existing_operation.household_id is distinct from p_household_id
      or existing_operation.meal_plan_id is distinct from p_meal_plan_id
      or existing_operation.week_start_date is distinct from p_week_start_date
      or existing_operation.action is distinct from normalized_action
      or existing_operation.occurred_at is distinct from p_occurred_at then
      raise exception using
        errcode = '22023',
        message = 'Meal-Plan-Completion-Operation passt nicht zum vorhandenen Ergebnis';
    end if;

    return query
    select existing_operation.household_id,
           existing_operation.meal_plan_id,
           existing_operation.week_start_date,
           existing_operation.result_completion_id,
           existing_operation.result_completion_state,
           existing_operation.result_completed_at,
           existing_operation.result_completion_revision,
           existing_operation.result_source_state,
           existing_operation.result_logical_source_key,
           existing_operation.source_type,
           existing_operation.operation_id,
           existing_operation.result_updated_at;
    return;
  end if;

  if not exists (
    select 1
    from public.household_members
    where household_id = p_household_id
      and user_id = uid
  ) then
    raise exception using errcode = '42501', message = 'Household-Mitgliedschaft fehlt';
  end if;

  -- Dieser Lock serialisiert zwei Complete-Aufrufe derselben Household-Woche.
  select * into plan
  from public.meal_plans
  where id = p_meal_plan_id
    and household_id = p_household_id
    and deleted_at is null
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Meal Plan nicht gefunden';
  end if;

  if plan.week_start_date is distinct from p_week_start_date then
    raise exception using
      errcode = '22023',
      message = 'Household-Woche passt nicht zum Meal Plan';
  end if;

  if normalized_action in ('complete', 'recomplete')
    and p_occurred_at::date > plan.week_start_date + 6 then
    raise exception using
      errcode = '22023',
      message = 'Meal-Plan-Woche ist abgelaufen';
  end if;

  if normalized_action = 'complete' then
    if plan.completion_state = 'completed' then
      -- Ein zweiter Client bestaetigt denselben Source Key ohne neue Revision.
      null;
    elsif plan.completion_id is not null then
      raise exception using
        errcode = '55000',
        message = 'Re-complete ist nach Reopen erforderlich';
    elsif not exists (
      select 1
      from public.meal_plan_entries
      where meal_plan_id = plan.id
        and household_id = plan.household_id
        and deleted_at is null
    ) then
      raise exception using
        errcode = '22023',
        message = 'Ein leerer Meal Plan kann nicht abgeschlossen werden';
    else
      update public.meal_plans
      set completion_state = 'completed',
          completion_id = pg_catalog.gen_random_uuid(),
          completed_at = p_occurred_at,
          completion_revision = plan.completion_revision + 1
      where id = plan.id;

      select * into plan
      from public.meal_plans
      where id = p_meal_plan_id;
    end if;
  elsif normalized_action = 'reopen' then
    if plan.completion_id is null then
      raise exception using
        errcode = '55000',
        message = 'Ein nicht abgeschlossener Meal Plan kann nicht geoeffnet werden';
    elsif plan.completion_state = 'completed' then
      update public.meal_plans
      set completion_state = 'open',
          completed_at = null,
          completion_revision = plan.completion_revision + 1
      where id = plan.id;

      select * into plan
      from public.meal_plans
      where id = p_meal_plan_id;
    end if;
  else
    if plan.completion_id is null then
      raise exception using
        errcode = '55000',
        message = 'Re-complete erfordert einen vorherigen Abschluss';
    elsif plan.completion_state = 'open' then
      if not exists (
        select 1
        from public.meal_plan_entries
        where meal_plan_id = plan.id
          and household_id = plan.household_id
          and deleted_at is null
      ) then
        raise exception using
          errcode = '22023',
          message = 'Ein leerer Meal Plan kann nicht erneut abgeschlossen werden';
      end if;

      update public.meal_plans
      set completion_state = 'completed',
          completed_at = p_occurred_at,
          completion_revision = plan.completion_revision + 1
      where id = plan.id;

      select * into plan
      from public.meal_plans
      where id = p_meal_plan_id;
    end if;
  end if;

  insert into public.meal_plan_completion_operations (
    actor_account_id,
    operation_id,
    household_id,
    meal_plan_id,
    week_start_date,
    action,
    source_type,
    occurred_at,
    result_completion_id,
    result_completion_state,
    result_completed_at,
    result_completion_revision,
    result_source_state,
    result_logical_source_key,
    result_updated_at
  )
  values (
    uid,
    p_operation_id,
    plan.household_id,
    plan.id,
    plan.week_start_date,
    normalized_action,
    'meal_plan_completed',
    p_occurred_at,
    plan.completion_id,
    plan.completion_state,
    plan.completed_at,
    plan.completion_revision,
    case when plan.completion_state = 'completed' then 'active' else 'reversed' end,
    'household:' || plan.household_id::text || ':meal_plan_completed:' || plan.completion_id::text,
    plan.updated_at
  );

  return query
  select plan.household_id,
         plan.id,
         plan.week_start_date,
         plan.completion_id,
         plan.completion_state,
         plan.completed_at,
         plan.completion_revision,
         case when plan.completion_state = 'completed' then 'active' else 'reversed' end,
         'household:' || plan.household_id::text || ':meal_plan_completed:' || plan.completion_id::text,
         'meal_plan_completed',
         p_operation_id,
         plan.updated_at;
end;
$function$;

ALTER TABLE "public"."cooking_sessions"
  ADD CONSTRAINT "cooking_sessions_actor_account_id_fkey" FOREIGN KEY (actor_account_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE "public"."cooking_sessions"
  ADD CONSTRAINT "cooking_sessions_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."cooking_sessions"
  ADD CONSTRAINT "cooking_sessions_recipe_id_fkey" FOREIGN KEY (recipe_id) REFERENCES public.recipes(id) ON DELETE RESTRICT;

ALTER TABLE "public"."recipe_publications"
  ADD CONSTRAINT "recipe_publications_actor_account_id_fkey" FOREIGN KEY (actor_account_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE "public"."recipe_publications"
  ADD CONSTRAINT "recipe_publications_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."recipe_publications"
  ADD CONSTRAINT "recipe_publications_recipe_id_fkey" FOREIGN KEY (recipe_id) REFERENCES public.recipes(id) ON DELETE RESTRICT;

ALTER TABLE "public"."shopping_runs"
  ADD CONSTRAINT "shopping_runs_actor_account_id_fkey" FOREIGN KEY (actor_account_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE "public"."shopping_runs"
  ADD CONSTRAINT "shopping_runs_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."transactions"
  ADD CONSTRAINT "transactions_consume_provenance_complete" CHECK ((((reason IS NULL) OR (reason <> 'consume'::text) OR ((operation_id IS NOT NULL) AND (consume_operation_id IS
    NOT NULL) AND (consume_action = ANY (ARRAY['consume'::text, 'redo'::text])))) AND (((consume_operation_id IS NULL) AND (consume_action IS NULL)) OR ((operation_id IS
    NOT NULL) AND (consume_operation_id IS NOT NULL) AND (consume_action IS
    NOT NULL) AND (operation_id <> consume_operation_id) AND
    (((consume_action = ANY (ARRAY['consume'::text, 'redo'::text])) AND (type = 'out'::text) AND (reason = 'consume'::text)) OR ((consume_action = 'undo'::text) AND (type =
    'in'::text) AND (reason IS NULL)))))));

CREATE INDEX cooking_sessions_household_updated_idx ON public.cooking_sessions USING btree (household_id, updated_at, id);

CREATE INDEX recipe_publications_household_revision_idx ON public.recipe_publications USING btree (household_id, source_revision, id);

CREATE INDEX recipe_publications_recipe_idx ON public.recipe_publications USING btree (recipe_id, updated_at, id);

CREATE INDEX shopping_runs_household_updated_idx ON public.shopping_runs USING btree (household_id, source_revision, id);

CREATE TRIGGER cooking_sessions_set_updated_at
  BEFORE UPDATE ON public.cooking_sessions
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER recipe_publications_set_updated_at
  BEFORE UPDATE ON public.recipe_publications
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER shopping_runs_set_updated_at
  BEFORE UPDATE ON public.shopping_runs
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE POLICY "cooking_sessions_member_read" ON "public"."cooking_sessions"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_household_member(cooking_sessions.household_id) AS is_household_member));

CREATE POLICY "private_meal_logs_own" ON "public"."private_meal_logs"
  FOR SELECT
  TO "authenticated"
  USING ((( SELECT auth.uid() AS uid) = owner_account_id));

CREATE POLICY "recipe_publications_member_read" ON "public"."recipe_publications"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_household_member(recipe_publications.household_id) AS is_household_member));

CREATE POLICY "shopping_runs_member_read" ON "public"."shopping_runs"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_household_member(shopping_runs.household_id) AS is_household_member));

COMMENT ON FUNCTION "public"."apply_shopping_run"(uuid, uuid, uuid, text, timestamp with time zone, date, bigint, uuid[], uuid[], jsonb) IS 'Schreibt Shopping Source Evidence vor dem Projection-Fold und behaelt die Run-ID bei Reverse, Restore und Retries.';

COMMENT ON FUNCTION "public"."complete_cooking_session"(uuid, uuid, uuid, uuid, text, uuid, timestamp with time zone, timestamp
  with time zone, date, bigint, jsonb) IS 'Schreibt Cooking Source Evidence vor dem Gamification-Command und bewahrt Source-Erfolg bei projection_pending.';

COMMENT ON FUNCTION "public"."publish_recipe"(uuid, uuid, uuid, uuid, text, timestamp with time zone, date, bigint, jsonb) IS 'Stores complete Recipe Publication Evidence before the shared projection command. Publish, withdraw, and republish retain one Publication ID.';

COMMENT ON TABLE "public"."cooking_sessions" IS 'Dauerhafte Cooking-Session-Evidence. Ein Reopen und Re-complete behalten dieselbe Session-ID.';

COMMENT ON TABLE "public"."recipe_publications" IS 'Durable household Recipe Publication Source. Full snapshot evidence is written before projection.';

COMMENT ON TABLE "public"."shopping_runs" IS 'Haushalt-Source-Evidence fuer nichtleere atomare Einkaufslaeufe. shopping_history ist keine Evidence.';

REVOKE ALL ON FUNCTION "private"."recipe_publication_snapshot_is_complete"(jsonb, uuid, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."apply_shopping_run"(uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, uuid[], uuid[], jsonb) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."apply_shopping_run"(uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, uuid[], uuid[], jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."apply_shopping_run"(uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, uuid[], uuid[], jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."apply_shopping_run"(uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, uuid[], uuid[], jsonb) TO "service_role";

GRANT EXECUTE
  ON FUNCTION "public"."complete_cooking_session"(uuid, uuid, uuid, uuid, text, uuid, timestamp WITH time zone, timestamp WITH time zone, date, bigint, jsonb)
  TO "authenticated";

REVOKE ALL
  ON FUNCTION "public"."complete_cooking_session"(uuid, uuid, uuid, uuid, text, uuid, timestamp WITH time zone, timestamp WITH time zone, date, bigint, jsonb)
  FROM "postgres";

GRANT EXECUTE
  ON FUNCTION "public"."complete_cooking_session"(uuid, uuid, uuid, uuid, text, uuid, timestamp WITH time zone, timestamp WITH time zone, date, bigint, jsonb)
  TO "postgres";

GRANT EXECUTE
  ON FUNCTION "public"."complete_cooking_session"(uuid, uuid, uuid, uuid, text, uuid, timestamp WITH time zone, timestamp WITH time zone, date, bigint, jsonb)
  TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."publish_recipe"(uuid, uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, jsonb) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."publish_recipe"(uuid, uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."publish_recipe"(uuid, uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."publish_recipe"(uuid, uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, jsonb) TO "service_role";

REVOKE ALL ON TABLE "public"."cooking_sessions" FROM "authenticated";

GRANT SELECT ON TABLE "public"."cooking_sessions" TO "authenticated";

REVOKE ALL ON TABLE "public"."cooking_sessions" FROM "service_role";

GRANT SELECT ON TABLE "public"."cooking_sessions" TO "service_role";

REVOKE ALL ON TABLE "public"."recipe_publications" FROM "authenticated";

GRANT SELECT ON TABLE "public"."recipe_publications" TO "authenticated";

REVOKE ALL ON TABLE "public"."recipe_publications" FROM "service_role";

GRANT SELECT ON TABLE "public"."recipe_publications" TO "service_role";

REVOKE ALL ON TABLE "public"."shopping_runs" FROM "authenticated";

GRANT SELECT ON TABLE "public"."shopping_runs" TO "authenticated";

REVOKE ALL ON TABLE "public"."shopping_runs" FROM "service_role";

GRANT SELECT ON TABLE "public"."shopping_runs" TO "service_role";

ALTER TABLE "public"."gamification_household_timezone_versions"
  ADD CONSTRAINT "gamification_household_timezone_versions_timezone_name_check" CHECK (private.is_valid_iana_timezone(timezone_name));

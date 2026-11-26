-- Durable Cooking Source Evidence owned by fam-hrci.
-- The generic Gamification command and projection boundary remains owned by fam-2j83.
-- This file adds the Cooking Source row and its one RPC only.

create table if not exists public.cooking_sessions (
  id uuid primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete restrict,
  actor_account_id uuid references public.profiles(id) on delete set null,
  state text not null,
  started_at timestamptz not null,
  completed_at timestamptz not null,
  domain_day date not null,
  source_revision bigint not null default 0,
  last_operation_id uuid,
  evidence_id uuid,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cooking_sessions_state_check
    check (state in ('completed', 'reopened')),
  constraint cooking_sessions_time_order_check
    check (completed_at >= started_at),
  constraint cooking_sessions_source_revision_check
    check (source_revision >= 0),
  constraint cooking_sessions_sync_revision_check
    check (sync_revision > 0)
);

create index if not exists cooking_sessions_household_updated_idx
  on public.cooking_sessions (household_id, updated_at, id);

alter table public.cooking_sessions enable row level security;
revoke all on table public.cooking_sessions from anon, authenticated, service_role;
create policy cooking_sessions_member_read
  on public.cooking_sessions
  for select to authenticated
  using ((select private.is_household_member(household_id)));
grant select on public.cooking_sessions to authenticated, service_role;

drop trigger if exists cooking_sessions_set_updated_at on public.cooking_sessions;
create trigger cooking_sessions_set_updated_at
  before update on public.cooking_sessions
  for each row execute function private.set_updated_at();

create or replace function public.complete_cooking_session(
  p_operation_id uuid,
  p_household_id uuid,
  p_cooking_session_id uuid,
  p_recipe_id uuid,
  p_action text,
  p_evidence_id uuid,
  p_started_at timestamptz,
  p_completed_at timestamptz,
  p_domain_day date,
  p_timezone_revision bigint,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function public.complete_cooking_session(
  uuid, uuid, uuid, uuid, text, uuid, timestamptz, timestamptz, date, bigint, jsonb
) from public, anon, authenticated, service_role;
grant execute on function public.complete_cooking_session(
  uuid, uuid, uuid, uuid, text, uuid, timestamptz, timestamptz, date, bigint, jsonb
) to authenticated, service_role;

comment on table public.cooking_sessions is
  'Dauerhafte Cooking-Session-Evidence. Ein Reopen und Re-complete behalten dieselbe Session-ID.';
comment on function public.complete_cooking_session(
  uuid, uuid, uuid, uuid, text, uuid, timestamptz, timestamptz, date, bigint, jsonb
) is
  'Schreibt Cooking Source Evidence vor dem Gamification-Command und bewahrt Source-Erfolg bei projection_pending.';

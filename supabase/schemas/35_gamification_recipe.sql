-- Recipe Source contract for recipe_contributed.
-- Shared command and projection behavior remains owned by the Gamification
-- command boundary. This file owns the durable Recipe source row, payload
-- validation, and the publish/withdraw/republish entry point.

create table if not exists public.recipe_publications (
  id uuid primary key,
  recipe_id uuid not null references public.recipes(id) on delete restrict,
  household_id uuid not null references public.households(id) on delete cascade,
  actor_account_id uuid references public.profiles(id) on delete set null,
  source_type text not null default 'recipe_contributed',
  completion_operation_id uuid not null,
  last_operation_id uuid not null,
  state text not null,
  snapshot jsonb not null,
  payload_digest text not null,
  logical_source_key text generated always as (
    'household:' || household_id::text || ':recipe_contributed:' || id::text
  ) stored,
  source_revision bigint not null default 0,
  occurred_at timestamptz not null,
  domain_day date not null,
  timezone_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sync_revision bigint not null default 1,
  constraint recipe_publications_source_type_check
    check (source_type = 'recipe_contributed'),
  constraint recipe_publications_state_check
    check (state in ('active', 'reversed')),
  constraint recipe_publications_snapshot_check
    check (jsonb_typeof(snapshot) = 'object'),
  constraint recipe_publications_payload_digest_check
    check (payload_digest ~ '^sha256:[0-9a-f]{64}$'),
  constraint recipe_publications_source_revision_check
    check (source_revision >= 0),
  constraint recipe_publications_timezone_revision_check
    check (timezone_revision > 0),
  constraint recipe_publications_sync_revision_check
    check (sync_revision > 0),
  constraint recipe_publications_completion_operation_unique
    unique (household_id, completion_operation_id),
  constraint recipe_publications_logical_source_key_unique
    unique (logical_source_key)
);

create index if not exists recipe_publications_household_revision_idx
  on public.recipe_publications (household_id, source_revision, id);
create index if not exists recipe_publications_recipe_idx
  on public.recipe_publications (recipe_id, updated_at, id);

alter table public.recipe_publications enable row level security;
revoke all on table public.recipe_publications from public, anon, authenticated, service_role;
create policy recipe_publications_member_read
  on public.recipe_publications
  for select to authenticated
  using ((select private.is_household_member(household_id)));
grant select on table public.recipe_publications to authenticated, service_role;

create or replace trigger recipe_publications_set_updated_at
  before update on public.recipe_publications
  for each row execute function private.set_updated_at();

create or replace function private.recipe_publication_snapshot_is_complete(
  p_snapshot jsonb,
  p_recipe_id uuid,
  p_household_id uuid
)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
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
  if not (p_snapshot ? 'instructions')
     or jsonb_typeof(p_snapshot -> 'instructions') not in ('string', 'null') then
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
       or nullif(trim(v_step ->> 'text'), '') is null
       or not (v_step ? 'timerMinutes')
       or jsonb_typeof(v_step -> 'timerMinutes') not in ('number', 'null') then
      return false;
    end if;
  end loop;

  return true;
exception
  when invalid_text_representation or numeric_value_out_of_range then
    return false;
end;
$$;

revoke all on function private.recipe_publication_snapshot_is_complete(jsonb, uuid, uuid)
  from public, anon, authenticated, service_role;

comment on table public.recipe_publications is
  'Durable household Recipe Publication Source. Full snapshot evidence is written before projection.';

create or replace function public.publish_recipe(
  p_operation_id uuid,
  p_household_id uuid,
  p_publication_id uuid,
  p_recipe_id uuid,
  p_action text,
  p_occurred_at timestamptz,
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
$$;

revoke all on function public.publish_recipe(
  uuid, uuid, uuid, uuid, text, timestamptz, date, bigint, jsonb
) from public, anon, authenticated, service_role;
grant execute on function public.publish_recipe(
  uuid, uuid, uuid, uuid, text, timestamptz, date, bigint, jsonb
) to authenticated, service_role;

comment on function public.publish_recipe(
  uuid, uuid, uuid, uuid, text, timestamptz, date, bigint, jsonb
) is
  'Stores complete Recipe Publication Evidence before the shared projection command. Publish, withdraw, and republish retain one Publication ID.';

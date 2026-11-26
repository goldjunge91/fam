-- Shopping Source contract for shopping_run_completed.
-- The local transfer transaction owns inventory and list writes. This boundary
-- stores the durable household Run and delegates the Source outcome to the
-- shared Gamification command handler.

create table if not exists public.shopping_runs (
  id uuid primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  actor_account_id uuid references public.profiles(id) on delete set null,
  source_type text not null default 'shopping_run_completed',
  completion_operation_id uuid not null,
  last_operation_id uuid not null,
  state text not null,
  transfer_leg_ids uuid[] not null,
  inventory_item_ids uuid[] not null,
  transfer_leg_count integer not null,
  inventory_item_count integer not null,
  source_revision bigint not null default 0,
  occurred_at timestamptz not null,
  domain_day date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sync_revision bigint not null default 1,
  constraint shopping_runs_source_type_check
    check (source_type = 'shopping_run_completed'),
  constraint shopping_runs_state_check
    check (state in ('active', 'reversed')),
  constraint shopping_runs_transfer_count_check
    check (transfer_leg_count > 0),
  constraint shopping_runs_inventory_count_check
    check (inventory_item_count > 0),
  constraint shopping_runs_transfer_ids_check
    check (cardinality(transfer_leg_ids) = transfer_leg_count),
  constraint shopping_runs_inventory_ids_check
    check (cardinality(inventory_item_ids) = inventory_item_count),
  constraint shopping_runs_nonempty_transfer_check
    check (cardinality(transfer_leg_ids) > 0 and cardinality(inventory_item_ids) > 0),
  constraint shopping_runs_matching_transfer_counts_check
    check (transfer_leg_count = inventory_item_count),
  constraint shopping_runs_source_revision_check
    check (source_revision >= 0),
  constraint shopping_runs_sync_revision_check
    check (sync_revision > 0),
  constraint shopping_runs_completion_operation_unique
    unique (household_id, completion_operation_id)
);

create index if not exists shopping_runs_household_updated_idx
  on public.shopping_runs (household_id, source_revision, id);

alter table public.shopping_runs enable row level security;
revoke all on table public.shopping_runs from public, anon, authenticated, service_role;
create policy shopping_runs_member_read
  on public.shopping_runs
  for select to authenticated
  using ((select private.is_household_member(household_id)));
grant select on table public.shopping_runs to authenticated, service_role;

drop trigger if exists shopping_runs_set_updated_at on public.shopping_runs;
create trigger shopping_runs_set_updated_at
  before update on public.shopping_runs
  for each row execute function private.set_updated_at();

create or replace function public.apply_shopping_run(
  p_operation_id uuid,
  p_household_id uuid,
  p_shopping_run_id uuid,
  p_action text,
  p_occurred_at timestamptz,
  p_domain_day date,
  p_timezone_revision bigint,
  p_transfer_leg_ids uuid[],
  p_inventory_item_ids uuid[],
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
$$;

revoke all on function public.apply_shopping_run(
  uuid, uuid, uuid, text, timestamptz, date, bigint, uuid[], uuid[], jsonb
) from public, anon, authenticated, service_role;
grant execute on function public.apply_shopping_run(
  uuid, uuid, uuid, text, timestamptz, date, bigint, uuid[], uuid[], jsonb
) to authenticated, service_role;

comment on table public.shopping_runs is
  'Haushalt-Source-Evidence fuer nichtleere atomare Einkaufslaeufe. shopping_history ist keine Evidence.';
comment on function public.apply_shopping_run(
  uuid, uuid, uuid, text, timestamptz, date, bigint, uuid[], uuid[], jsonb
) is
  'Schreibt Shopping Source Evidence vor dem Projection-Fold und behaelt die Run-ID bei Reverse, Restore und Retries.';

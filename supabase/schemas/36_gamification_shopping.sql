-- Shopping Source contract for shopping_run_completed.
-- Neue Abschlüsse verwenden apply_shopping_run_with_history.
-- Rücknahmen und Wiederherstellungen verwenden die ursprünglichen Belege.

create table if not exists public.shopping_runs (
  id uuid primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  actor_account_id uuid references public.profiles(id) on delete set null,
  source_type text not null default 'shopping_run_completed',
  completion_operation_id uuid not null,
  history_digest text,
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
  v_run public.shopping_runs%rowtype;
  v_leg record;
  v_count integer := 0;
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

  -- Abgleichsnummern eines Haushalts müssen in derselben Reihenfolge sichtbar werden.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('shopping_history:' || p_household_id::text, 701)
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

  select run.* into v_run
  from public.shopping_runs as run
  where run.id = p_shopping_run_id
    and run.household_id = p_household_id
  for update;

  if (p_action = 'complete' and v_run.id is not null)
     or (p_action = 'reverse' and v_run.state is distinct from 'active')
     or (p_action = 'restore' and v_run.state is distinct from 'reversed') then
    raise exception using errcode = '22023', message = 'shopping_run_invalid_transition';
  end if;

  if p_action = 'complete' then
    insert into public.shopping_runs (
      id, household_id, actor_account_id, source_type,
      completion_operation_id, last_operation_id, state,
      transfer_leg_ids, inventory_item_ids, transfer_leg_count,
      inventory_item_count, source_revision, occurred_at, domain_day
    ) values (
      p_shopping_run_id, p_household_id, v_actor_account_id, 'shopping_run_completed',
      p_operation_id, p_operation_id, 'active',
      p_transfer_leg_ids, p_inventory_item_ids, cardinality(p_transfer_leg_ids),
      cardinality(p_inventory_item_ids), 1, p_occurred_at, p_domain_day
    );
  else
    if v_run.transfer_leg_ids is distinct from p_transfer_leg_ids
       or v_run.inventory_item_ids is distinct from p_inventory_item_ids
       or v_run.occurred_at is distinct from p_occurred_at
       or v_run.domain_day is distinct from p_domain_day
       or not exists (
         select 1 from public.gamification_household_evidence e
         where e.household_id = p_household_id and e.operation_id = v_run.completion_operation_id
           and e.source_completion_id = v_run.id and e.action = 'complete'
           and e.timezone_revision = p_timezone_revision and e.payload = p_payload
       ) then
      raise exception using errcode = '22023', message = 'shopping_run_evidence_mismatch';
    end if;

    -- Die Abschlussreihenfolge bleibt bindend. Die Sperrreihenfolge folgt der Los-ID.
    perform 1 from public.fridge_items
     where household_id = p_household_id and id = any(v_run.inventory_item_ids)
     order by id for update;

    for v_leg in
      select item.id, item.product_id, item.location_id, original.quantity, latest.id as previous_id
      from unnest(v_run.transfer_leg_ids, v_run.inventory_item_ids) with ordinality as leg(tx, lot, pos)
      join public.shopping_history h
        on h.household_id = p_household_id and h.shopping_run_id = v_run.id
       and h.transaction_id = leg.tx and h.inventory_item_id = leg.lot
       and h.evidence_id::text = p_payload -> 'evidenceIds' ->> (leg.pos::int - 1)
       and h.shopping_item_id is not null and h.run_state = v_run.state
       and h.completed_by is not distinct from v_run.actor_account_id and h.completed_at = v_run.occurred_at
      join public.transactions original
        on original.household_id = h.household_id and original.id = leg.tx
       and original.fridge_item_id = leg.lot and original.actor is not distinct from v_run.actor_account_id
       and original.type = 'in' and original.reason is null and original.operation_id is null
       and original.reversal_of is null and not original.undone
       and original.quantity = h.quantity * 1000 and original.product_id is not distinct from h.product_id
      join public.fridge_items item
        on item.household_id = h.household_id and item.id = leg.lot
       and item.added_by is not distinct from original.actor and item.product_id is not distinct from original.product_id
       and item.location_id is not distinct from original.location_id
       and item.name = h.item_name and item.unit = h.unit and item.expiry_date is not distinct from h.expiry_date
       and item.package_size is not distinct from h.package_size * 1000
       and item.package_size_unit is not distinct from h.package_size_unit
       -- Beide Fremdschlüssel setzen bei Profillöschung denselben Transaktionszeitpunkt.
       and item.opened_at is null and not item.vacuum_sealed and item.updated_at <= v_run.updated_at
      join lateral (
        select t.id, t.type, t.quantity, count(*) over () as leg_count
        from public.transactions t
        where t.household_id = h.household_id and t.fridge_item_id = item.id
        order by t.sync_sequence desc limit 1
      ) latest on latest.leg_count = v_run.source_revision and latest.quantity = original.quantity
      where not exists (
        select 1 from public.transactions split
        where split.household_id = p_household_id and split.origin_item_id = item.id
      ) and (
        (p_action = 'reverse' and latest.type = 'in' and item.deleted_at is null and item.quantity = original.quantity)
        or (p_action = 'restore' and latest.type = 'out' and item.deleted_at is not null and item.quantity = 0)
      )
    loop
      -- Jede Gegenbuchung bezieht sich auf die unmittelbar vorherige Buchung dieses Loses.
      insert into public.transactions (household_id, fridge_item_id, product_id, actor, type, quantity, location_id, reversal_of)
      values (p_household_id, v_leg.id, v_leg.product_id, v_actor_account_id,
              case when p_action = 'reverse' then 'out' else 'in' end,
              v_leg.quantity, v_leg.location_id, v_leg.previous_id);
      update public.fridge_items
         set quantity = case when p_action = 'reverse' then 0 else v_leg.quantity end,
             deleted_at = case when p_action = 'reverse' then now() else null end
       where household_id = p_household_id and id = v_leg.id;
      v_count := v_count + 1;
    end loop;

    if v_count <> v_run.transfer_leg_count then
      raise exception using errcode = '22023', message = 'shopping_run_inventory_conflict';
    end if;

    update public.shopping_runs
       set last_operation_id = p_operation_id,
           state = case when p_action = 'reverse' then 'reversed' else 'active' end,
           source_revision = v_run.source_revision + 1
     where id = p_shopping_run_id
       and household_id = p_household_id;

    update public.shopping_history
       set run_state = case when p_action = 'reverse' then 'reversed' else 'active' end,
           sync_sequence = default
     where shopping_run_id = p_shopping_run_id and household_id = p_household_id;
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

  -- Ein Haushalt kann auch ohne Teilnahme einkaufen. Der ursprüngliche
  -- Abschluss bestimmt, ob spätere Gegenaktionen Belohnungen betreffen.
  if (p_action = 'complete' and not exists (
    select 1 from public.gamification_household_intervals i
     where i.household_id = p_household_id and i.owner_account_id = v_actor_account_id
       and i.started_at <= p_occurred_at and (i.ended_at is null or i.ended_at > p_occurred_at)
  )) or (p_action <> 'complete' and not exists (
    select 1 from public.gamification_source_outcomes o
     where o.scope_type = 'household' and o.scope_id = p_household_id
       and o.source_type = 'shopping_run_completed' and o.source_completion_id = v_run.id
  )) then
    update public.gamification_household_evidence
       set projection_state = 'projection_confirmed', source_revision = coalesce(v_run.source_revision,0) + 1
     where household_id = p_household_id and operation_id = p_operation_id;
    v_stored_response := jsonb_build_object('participation', 'inactive');
    insert into public.gamification_command_results (
      actor_account_id, operation_id, command_kind, payload_digest, normalized_command, result_payload, result_code
    ) values (
      v_actor_account_id, p_operation_id, v_normalized_command ->> 'kind', v_payload_digest,
      v_normalized_command, v_stored_response, 'noop'
    );
    return jsonb_build_object('operationId', p_operation_id, 'payloadDigest', v_payload_digest,
      'resultCode', 'noop', 'response', v_stored_response);
  end if;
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

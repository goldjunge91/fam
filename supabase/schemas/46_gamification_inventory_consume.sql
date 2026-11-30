-- Rescue-Nachweis fuer inventory_consumed.
-- Der Fold liest nur das Payload. Er join't fridge_items nicht.
-- expiry_date wird beim Ledger-Insert in das Payload kopiert.
-- Ein Payload ohne Datum ist keine Rettung und wirft nicht.
-- Das Fenster ist millisekundengenau:
-- [MHD 00:00 UTC minus 3 Tage, naechster UTC-Tag).

create table if not exists private.inventory_consumed_outcome_payloads (
  household_id uuid not null references public.households (id) on delete cascade,
  source_completion_id uuid not null,
  occurred_at timestamptz not null,
  payload jsonb not null,
  state text not null,
  primary key (household_id, source_completion_id),
  constraint inventory_consumed_outcome_payloads_payload_object
    check (jsonb_typeof(payload) = 'object'),
  constraint inventory_consumed_outcome_payloads_state_check
    check (state in ('active', 'reversed'))
);

alter table private.inventory_consumed_outcome_payloads enable row level security;

drop policy if exists inventory_consumed_outcome_payloads_deny
  on private.inventory_consumed_outcome_payloads;
create policy inventory_consumed_outcome_payloads_deny
  on private.inventory_consumed_outcome_payloads
  for all
  using (false)
  with check (false);

revoke all on table private.inventory_consumed_outcome_payloads
  from public, anon, authenticated, service_role;

create or replace function private.inventory_consumed_is_rescued(
  p_occurred_at timestamptz,
  p_payload jsonb
)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_text text;
  v_expiry date;
  v_occurred timestamptz;
  v_start timestamptz;
  v_end timestamptz;
begin
  if p_occurred_at is null
     or p_payload is null
     or pg_catalog.jsonb_typeof(p_payload) <> 'object'
     or not (p_payload ? 'expiry_date')
     or pg_catalog.jsonb_typeof(p_payload -> 'expiry_date') <> 'string' then
    return false;
  end if;

  v_text := p_payload ->> 'expiry_date';
  if v_text is null or v_text !~ '^\d{4}-\d{2}-\d{2}$' then
    return false;
  end if;

  begin
    v_expiry := v_text::date;
  exception when others then
    return false;
  end;
  if pg_catalog.to_char(v_expiry, 'YYYY-MM-DD') is distinct from v_text then
    return false;
  end if;

  v_occurred := pg_catalog.date_trunc('milliseconds', p_occurred_at);
  v_start := ((v_expiry - 3)::timestamp at time zone 'UTC');
  v_end := ((v_expiry + 1)::timestamp at time zone 'UTC');
  return v_occurred >= v_start and v_occurred < v_end;
end;
$$;

revoke all on function private.inventory_consumed_is_rescued(timestamptz, jsonb)
  from public, anon, authenticated, service_role;

create or replace function private.fold_inventory_consumed_rescue(p_household_id uuid)
returns table (rescued_count integer, plain_count integer)
language sql
stable
set search_path = ''
as $$
  select
    coalesce(pg_catalog.sum(case when qualified.rescued then 1 else 0 end), 0)::integer,
    coalesce(pg_catalog.sum(case when not qualified.rescued then 1 else 0 end), 0)::integer
  from (
    select private.inventory_consumed_is_rescued(row.occurred_at, row.payload) as rescued
    from private.inventory_consumed_outcome_payloads as row
    where row.household_id = p_household_id
      and row.state = 'active'
  ) as qualified;
$$;

revoke all on function private.fold_inventory_consumed_rescue(uuid)
  from public, anon, authenticated, service_role;

-- Ein Fehler im Payload-Trigger rollt die ausloesende Buchung nicht zurueck.
create or replace function private.record_inventory_consumed_payload()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expiry date;
  v_payload jsonb;
  v_occurred timestamptz;
begin
  if new.consume_operation_id is null or new.consume_action is null then
    return null;
  end if;

  if new.consume_action = 'undo' then
    update private.inventory_consumed_outcome_payloads as row
    set state = 'reversed'
    where row.household_id = new.household_id
      and row.source_completion_id = new.consume_operation_id
      and row.state is distinct from 'reversed';
    return null;
  end if;

  if new.consume_action not in ('consume', 'redo')
     or new.reason is distinct from 'consume'
     or new.type is distinct from 'out' then
    return null;
  end if;

  v_occurred := pg_catalog.date_trunc('milliseconds', new.created_at);
  select item.expiry_date
    into v_expiry
  from public.fridge_items as item
  where item.id = new.fridge_item_id
    and item.household_id = new.household_id;

  if v_expiry is null then
    v_payload := '{}'::jsonb;
  else
    v_payload := pg_catalog.jsonb_build_object(
      'expiry_date',
      pg_catalog.to_char(v_expiry, 'YYYY-MM-DD')
    );
  end if;

  insert into private.inventory_consumed_outcome_payloads (
    household_id, source_completion_id, occurred_at, payload, state
  ) values (
    new.household_id,
    new.consume_operation_id,
    v_occurred,
    v_payload,
    'active'
  )
  on conflict (household_id, source_completion_id) do update
    set occurred_at = excluded.occurred_at,
        payload = excluded.payload,
        state = 'active'
    where private.inventory_consumed_outcome_payloads.occurred_at
        is distinct from excluded.occurred_at
       or private.inventory_consumed_outcome_payloads.payload
        is distinct from excluded.payload
       or private.inventory_consumed_outcome_payloads.state
        is distinct from 'active';

  return null;
exception when others then
  return null;
end;
$$;

revoke all on function private.record_inventory_consumed_payload()
  from public, anon, authenticated, service_role;

drop trigger if exists transactions_record_inventory_consumed_payload
  on public.transactions;
create trigger transactions_record_inventory_consumed_payload
  after insert on public.transactions
  for each row
  execute function private.record_inventory_consumed_payload();

comment on function private.fold_inventory_consumed_rescue(uuid) is
  'Zaehlt aktive inventory_consumed-Payloads. rescued gilt nur bis 3 Tage vor expiry_date. Kein Join auf fridge_items. Kein Client-Grant.';

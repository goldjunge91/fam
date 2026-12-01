-- Rescue-Nachweis fuer inventory_consumed.
-- Der Nachweis steht auf der Consume-Zeile (consume_expiry_date).
-- Der Trigger liest fridge_items nicht.
-- Redo setzt nur state auf active und behaelt occurred_at und payload.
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

-- Ein Fehler im Payload-Lauf bleibt hier stehen. Der naechste Lauf holt ihn nach.
-- Die ausloesende Buchung wird nicht zurueckgerollt.
create table if not exists private.inventory_consumed_projection_jobs (
  household_id uuid primary key references public.households (id) on delete cascade,
  status text not null default 'pending',
  attempts integer not null default 0,
  last_error text,
  updated_at timestamptz not null default now(),
  constraint inventory_consumed_projection_jobs_status_check
    check (status in ('pending', 'completed')),
  constraint inventory_consumed_projection_jobs_attempts_check
    check (attempts >= 0)
);

alter table private.inventory_consumed_projection_jobs enable row level security;

drop policy if exists inventory_consumed_projection_jobs_deny
  on private.inventory_consumed_projection_jobs;
create policy inventory_consumed_projection_jobs_deny
  on private.inventory_consumed_projection_jobs
  for all
  using (false)
  with check (false);

revoke all on table private.inventory_consumed_projection_jobs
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
      and not exists (
        select 1
        from public.transactions as undo
        where undo.household_id = row.household_id
          and undo.consume_operation_id = row.source_completion_id
          and undo.consume_action = 'undo'
          and not exists (
            select 1
            from public.transactions as redo
            where redo.household_id = undo.household_id
              and redo.consume_operation_id = undo.consume_operation_id
              and redo.consume_action = 'redo'
              and redo.sync_sequence > undo.sync_sequence
          )
      )
  ) as qualified;
$$;

revoke all on function private.fold_inventory_consumed_rescue(uuid)
  from public, anon, authenticated, service_role;

-- Baut die Payload-Zeilen aus den Consume-Buchungen neu.
-- occurred_at und payload kommen nur von der urspruenglichen Consume-Zeile.
-- Ein spaeterer Lauf ueberschreibt diesen Nachweis nicht.
-- Redo und Undo aendern nur state.
create or replace function private.replay_inventory_consumed_payloads(p_household_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_household_id is null then
    return;
  end if;

  insert into private.inventory_consumed_outcome_payloads (
    household_id, source_completion_id, occurred_at, payload, state
  )
  select
    transaction.household_id,
    transaction.consume_operation_id,
    pg_catalog.date_trunc('milliseconds', transaction.created_at),
    case
      when transaction.consume_expiry_date is null then '{}'::jsonb
      else pg_catalog.jsonb_build_object(
        'expiry_date',
        pg_catalog.to_char(transaction.consume_expiry_date, 'YYYY-MM-DD')
      )
    end,
    'active'
  from public.transactions as transaction
  where transaction.household_id = p_household_id
    and transaction.consume_action = 'consume'
    and transaction.type = 'out'
    and transaction.reason = 'consume'
    and transaction.consume_operation_id is not null
  on conflict (household_id, source_completion_id) do nothing;

  update private.inventory_consumed_outcome_payloads as row
  set state = next_state.state
  from (
    select
      payload_row.household_id,
      payload_row.source_completion_id,
      case
        when exists (
          select 1
          from public.transactions as redo
          where redo.household_id = payload_row.household_id
            and redo.consume_operation_id = payload_row.source_completion_id
            and redo.consume_action = 'redo'
            and not exists (
              select 1
              from public.transactions as undo
              where undo.household_id = redo.household_id
                and undo.consume_operation_id = redo.consume_operation_id
                and undo.consume_action = 'undo'
                and undo.sync_sequence > redo.sync_sequence
            )
        ) then 'active'
        when exists (
          select 1
          from public.transactions as undo
          where undo.household_id = payload_row.household_id
            and undo.consume_operation_id = payload_row.source_completion_id
            and undo.consume_action = 'undo'
        ) then 'reversed'
        else 'active'
      end as state
    from private.inventory_consumed_outcome_payloads as payload_row
    where payload_row.household_id = p_household_id
  ) as next_state
  where row.household_id = next_state.household_id
    and row.source_completion_id = next_state.source_completion_id
    and row.state is distinct from next_state.state;
end;
$$;

revoke all on function private.replay_inventory_consumed_payloads(uuid)
  from public, anon, authenticated, service_role;

-- Projektionsgrenze: der Lauf liegt in einem Savepoint. Ein Fehler bleibt
-- im Job stehen und rollt die ausloesende Buchung nicht zurueck.
create or replace function private.project_inventory_consumed_payloads(p_household_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text;
begin
  if p_household_id is null then
    return;
  end if;

  begin
    perform private.replay_inventory_consumed_payloads(p_household_id);
    update private.inventory_consumed_projection_jobs as job
    set status = 'completed',
        last_error = null,
        updated_at = pg_catalog.now()
    where job.household_id = p_household_id
      and job.status is distinct from 'completed';
  exception when others then
    v_error := sqlerrm;
    insert into private.inventory_consumed_projection_jobs (
      household_id, status, attempts, last_error
    ) values (p_household_id, 'pending', 1, v_error)
    on conflict (household_id) do update
      set status = 'pending',
          attempts = private.inventory_consumed_projection_jobs.attempts + 1,
          last_error = excluded.last_error,
          updated_at = pg_catalog.now();
  end;
end;
$$;

revoke all on function private.project_inventory_consumed_payloads(uuid)
  from public, anon, authenticated, service_role;

create or replace function private.record_inventory_consumed_payload()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.consume_operation_id is null or new.consume_action is null then
    return null;
  end if;

  if new.consume_action = 'undo' then
    if new.type is distinct from 'in' then
      return null;
    end if;
  elsif new.consume_action in ('consume', 'redo') then
    if new.reason is distinct from 'consume' or new.type is distinct from 'out' then
      return null;
    end if;
  else
    return null;
  end if;

  perform private.project_inventory_consumed_payloads(new.household_id);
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
  'Zaehlt aktive inventory_consumed-Payloads. rescued gilt nur bis 3 Tage vor expiry_date. Kein Join auf fridge_items. Ein committetes Undo ohne spaeteres Redo zaehlt nicht, auch wenn der State-Schreibvorgang fehlschlug. Kein Client-Grant.';

comment on function private.replay_inventory_consumed_payloads(uuid) is
  'Schreibt den Consume-Nachweis aus consume_expiry_date. fridge_items wird nicht gelesen. Redo aendert nur state.';

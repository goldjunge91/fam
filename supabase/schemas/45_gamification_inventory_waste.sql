-- Waste-Quelle inventory_wasted.
-- Der Fold liest das Bestands-Ledger. type=waste mit reason expired, spoiled
-- oder other wird ein Household-Outcome. undone oder eine Gegenbuchung
-- (reversal_of) setzt den Stand auf reversed. Ein zweiter Lauf ohne
-- Aenderung schreibt nichts neu. occurred_at wird auf Millisekunden gekuerzt.
-- domain_day folgt der Zeitzonenversion mit effective_at <= occurred_at.
-- Ohne solche Version entsteht keine Outcome-Zeile.

create table if not exists private.inventory_waste_projection_jobs (
  household_id uuid primary key references public.households (id) on delete cascade,
  status text not null default 'pending',
  attempts integer not null default 0,
  last_error text,
  updated_at timestamptz not null default now(),
  constraint inventory_waste_projection_jobs_status_check
    check (status in ('pending', 'completed')),
  constraint inventory_waste_projection_jobs_attempts_check
    check (attempts >= 0)
);

alter table private.inventory_waste_projection_jobs enable row level security;

drop policy if exists inventory_waste_projection_jobs_deny
  on private.inventory_waste_projection_jobs;
create policy inventory_waste_projection_jobs_deny
  on private.inventory_waste_projection_jobs
  for all
  using (false)
  with check (false);

revoke all on table private.inventory_waste_projection_jobs
  from public, anon, authenticated, service_role;

create or replace function private.fold_inventory_waste_sources(p_household_id uuid)
returns table (active_count integer, reversed_count integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_household_id is null then
    return query select 0, 0;
    return;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('gamification:inventory_wasted:' || p_household_id::text, 701)
  );

  insert into public.gamification_source_outcomes (
    scope_type,
    scope_id,
    actor_account_id,
    source_type,
    source_definition_version,
    source_completion_id,
    occurred_at,
    domain_day,
    timezone_revision,
    state,
    source_revision,
    last_operation_id
  )
  select
    'household',
    waste.household_id,
    waste.actor,
    'inventory_wasted',
    1,
    waste.id,
    waste.occurred_at,
    (waste.occurred_at at time zone timezone_version.timezone_name)::date,
    timezone_version.timezone_revision,
    case when waste.undone or waste.reversal_id is not null then 'reversed' else 'active' end,
    1,
    coalesce(waste.reversal_id, waste.id)
  from (
    select
      transaction.id,
      transaction.household_id,
      transaction.actor,
      date_trunc('milliseconds', transaction.created_at) as occurred_at,
      transaction.undone,
      (
        select reversal.id
        from public.transactions as reversal
        where reversal.household_id = transaction.household_id
          and reversal.reversal_of = transaction.id
        order by reversal.created_at, reversal.id
        limit 1
      ) as reversal_id
    from public.transactions as transaction
    where transaction.household_id = p_household_id
      and transaction.type = 'waste'
      and transaction.reason in ('expired', 'spoiled', 'other')
  ) as waste
  join lateral (
    select
      version.timezone_name,
      version.timezone_revision
    from public.gamification_household_timezone_versions as version
    where version.household_id = waste.household_id
      and version.effective_at <= waste.occurred_at
    order by version.effective_at desc, version.timezone_revision desc
    limit 1
  ) as timezone_version on true
  on conflict (scope_type, scope_id, source_type, source_completion_id) do update
    set state = excluded.state,
        occurred_at = excluded.occurred_at,
        domain_day = excluded.domain_day,
        timezone_revision = excluded.timezone_revision,
        actor_account_id = excluded.actor_account_id,
        last_operation_id = excluded.last_operation_id,
        source_revision = public.gamification_source_outcomes.source_revision + 1,
        updated_at = pg_catalog.now()
    where public.gamification_source_outcomes.state is distinct from excluded.state
       or public.gamification_source_outcomes.occurred_at is distinct from excluded.occurred_at
       or public.gamification_source_outcomes.domain_day is distinct from excluded.domain_day
       or public.gamification_source_outcomes.timezone_revision is distinct from excluded.timezone_revision;

  if exists (
    select 1
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = 'household'
      and outcome.scope_id = p_household_id
      and outcome.source_type = 'inventory_wasted'
  ) then
    perform private.fold_gamification_household_progress(p_household_id);
  end if;

  return query
  select
    count(*) filter (where outcome.state = 'active')::integer,
    count(*) filter (where outcome.state = 'reversed')::integer
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = 'household'
    and outcome.scope_id = p_household_id
    and outcome.source_type = 'inventory_wasted';
end;
$$;

revoke all on function private.fold_inventory_waste_sources(uuid)
  from public, anon, authenticated, service_role;

-- Projektionsgrenze: der Fold laeuft in einem Savepoint. Ein Fehler bleibt
-- im Job stehen und rollt die ausloesende Buchung nicht zurueck.
create or replace function private.project_inventory_waste_sources(p_household_id uuid)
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
    perform private.fold_inventory_waste_sources(p_household_id);
    update private.inventory_waste_projection_jobs as job
    set status = 'completed',
        last_error = null,
        updated_at = pg_catalog.now()
    where job.household_id = p_household_id
      and job.status is distinct from 'completed';
  exception when others then
    v_error := sqlerrm;
    insert into private.inventory_waste_projection_jobs (
      household_id, status, attempts, last_error
    ) values (p_household_id, 'pending', 1, v_error)
    on conflict (household_id) do update
      set status = 'pending',
          attempts = private.inventory_waste_projection_jobs.attempts + 1,
          last_error = excluded.last_error,
          updated_at = pg_catalog.now();
  end;
end;
$$;

revoke all on function private.project_inventory_waste_sources(uuid)
  from public, anon, authenticated, service_role;

create or replace function private.fold_inventory_waste_from_transaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_fold boolean;
begin
  v_fold := new.type = 'waste';
  if not v_fold and new.reversal_of is not null then
    select exists (
      select 1
      from public.transactions as original
      where original.id = new.reversal_of
        and original.household_id = new.household_id
        and original.type = 'waste'
    )
    into v_fold;
  end if;

  if v_fold then
    perform private.project_inventory_waste_sources(new.household_id);
  end if;
  return null;
end;
$$;

revoke all on function private.fold_inventory_waste_from_transaction()
  from public, anon, authenticated, service_role;

drop trigger if exists transactions_fold_inventory_waste on public.transactions;
create trigger transactions_fold_inventory_waste
  after insert or update of undone, reversal_of
  on public.transactions
  for each row
  execute function private.fold_inventory_waste_from_transaction();

create or replace function private.fold_inventory_waste_from_timezone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.project_inventory_waste_sources(new.household_id);
  return null;
end;
$$;

revoke all on function private.fold_inventory_waste_from_timezone()
  from public, anon, authenticated, service_role;

drop trigger if exists gamification_household_timezone_fold_inventory_waste
  on public.gamification_household_timezone_versions;
create trigger gamification_household_timezone_fold_inventory_waste
  after insert
  on public.gamification_household_timezone_versions
  for each row
  execute function private.fold_inventory_waste_from_timezone();

comment on function private.fold_inventory_waste_sources(uuid) is
  'Faltet Waste-Transaktionen eines Haushalts zu inventory_wasted. Die Zeitzonenversion gilt nur, wenn effective_at <= occurred_at. Reversed zaehlt nicht als aktiv. Kein Client-Grant.';

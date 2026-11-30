-- Waste-Quelle inventory_wasted.
-- Der Fold liest das Bestands-Ledger. type=waste mit reason expired, spoiled
-- oder other wird ein Household-Outcome. undone oder eine Gegenbuchung
-- (reversal_of) setzt den Stand auf reversed. Ein zweiter Lauf ohne
-- Aenderung schreibt nichts neu. occurred_at wird auf Millisekunden gekuerzt.

create or replace function private.fold_inventory_waste_sources(p_household_id uuid)
returns table (active_count integer, reversed_count integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_timezone text := 'UTC';
  v_timezone_revision bigint := 1;
begin
  if p_household_id is null then
    return query select 0, 0;
    return;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('gamification:inventory_wasted:' || p_household_id::text, 701)
  );

  select timezone_version.timezone_name, timezone_version.timezone_revision
    into v_timezone, v_timezone_revision
  from public.gamification_household_timezone_versions as timezone_version
  where timezone_version.household_id = p_household_id
  order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
  limit 1;
  v_timezone := coalesce(v_timezone, 'UTC');
  v_timezone_revision := coalesce(v_timezone_revision, 1);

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
    date_trunc('milliseconds', waste.created_at),
    (date_trunc('milliseconds', waste.created_at) at time zone v_timezone)::date,
    v_timezone_revision,
    case when waste.undone or waste.reversal_id is not null then 'reversed' else 'active' end,
    1,
    coalesce(waste.reversal_id, waste.id)
  from (
    select
      transaction.id,
      transaction.household_id,
      transaction.actor,
      transaction.created_at,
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
  on conflict (scope_type, scope_id, source_type, source_completion_id) do update
    set state = excluded.state,
        occurred_at = excluded.occurred_at,
        domain_day = excluded.domain_day,
        timezone_revision = excluded.timezone_revision,
        actor_account_id = excluded.actor_account_id,
        last_operation_id = excluded.last_operation_id,
        source_revision = public.gamification_source_outcomes.source_revision + 1,
        updated_at = now()
    where public.gamification_source_outcomes.state is distinct from excluded.state
       or public.gamification_source_outcomes.occurred_at is distinct from excluded.occurred_at;

  perform private.fold_gamification_household_progress(p_household_id);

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

create or replace function private.fold_inventory_waste_from_transaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.type = 'waste' or new.reversal_of is not null or new.undone then
    perform private.fold_inventory_waste_sources(new.household_id);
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

comment on function private.fold_inventory_waste_sources(uuid) is
  'Faltet Waste-Transaktionen eines Haushalts zu inventory_wasted. Reversed zaehlt nicht als aktiv. Kein Client-Grant.';

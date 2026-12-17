-- Alle Zugänge, Buchungen und bestätigten Positionen teilen eine Transaktion.
create or replace function public.apply_shopping_run_with_history(
  p_operation_id uuid, p_household_id uuid, p_shopping_run_id uuid, p_action text,
  p_occurred_at timestamptz, p_domain_day date, p_timezone_revision bigint,
  p_transfer_leg_ids uuid[], p_inventory_item_ids uuid[], p_payload jsonb, p_history jsonb
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  result jsonb;
  actor_id uuid := auth.uid();
  digest text := encode(sha256(convert_to(p_history::text, 'UTF8')), 'hex');
  prior_digest text;
  line record;
  pos integer := 0;
  units bigint;
begin
  if p_action is null or p_action not in ('complete','import') or jsonb_typeof(p_history) is distinct from 'array'
     or jsonb_array_length(p_history) is distinct from cardinality(p_inventory_item_ids)
     or jsonb_array_length(p_payload -> 'evidenceIds') is distinct from cardinality(p_inventory_item_ids)
  then
    raise exception using errcode = '22023', message = 'shopping_history_invalid';
  end if;

  result := public.apply_shopping_run(
    p_operation_id, p_household_id, p_shopping_run_id, 'complete', p_occurred_at, p_domain_day,
    p_timezone_revision, p_transfer_leg_ids, p_inventory_item_ids, p_payload
  );
  select history_digest into strict prior_digest from public.shopping_runs
    where id = p_shopping_run_id and household_id = p_household_id
      and completion_operation_id = p_operation_id and actor_account_id = actor_id for update;
  if prior_digest is not null then
    if prior_digest <> digest then
      raise exception using errcode = '23505', message = 'shopping_history_payload_mismatch';
    end if;
    return result;
  end if;

  if p_action = 'import' and not exists (
    select 1 from public.shopping_runs r where r.id = p_shopping_run_id
      and r.state = 'active' and r.source_revision = 1 and r.occurred_at = p_occurred_at
      and r.domain_day = p_domain_day and r.transfer_leg_ids = p_transfer_leg_ids
      and r.inventory_item_ids = p_inventory_item_ids
  ) then
    raise exception using errcode = '22023', message = 'shopping_history_import_mismatch';
  end if;

  for line in select * from jsonb_to_recordset(p_history) as input(
    id uuid, shopping_item_id uuid, item_name text, product_id uuid, quantity numeric, unit text,
    package_size numeric, package_size_unit text, category_id text, category_source text,
    category_classifier_version text, location_id uuid, location_kind text, expiry_date date
  ) loop
    pos := pos + 1;
    units := line.quantity * 1000;
    if line.shopping_item_id is null or units <= 0 or units <> line.quantity * 1000
       or line.package_size * 1000 <> round(line.package_size * 1000)
       or p_payload -> 'evidenceIds' ->> (pos - 1) is null then
      raise exception using errcode = '22023', message = 'shopping_history_invalid';
    end if;
    if line.location_id is not null and not exists (
      select 1 from public.storage_locations where id = line.location_id
        and household_id = p_household_id and deleted_at is null
    ) then
      raise exception using errcode = '42501', message = 'shopping_history_invalid_location';
    end if;
    if p_action = 'import' then
      -- Ein früherer Abschluss hat Liste, Zugang und Bestand bereits einzeln übertragen.
      -- Prüfe den ursprünglichen Zugang. Der heutige Restbestand darf davon abweichen.
      if not exists (
        select 1 from public.transactions t
        join public.fridge_items f on f.id = t.fridge_item_id and f.household_id = t.household_id
        join public.shopping_list_items s on s.id = line.shopping_item_id and s.household_id = t.household_id
        where t.household_id = p_household_id and t.actor = actor_id
          and t.id = p_transfer_leg_ids[pos] and t.fridge_item_id = p_inventory_item_ids[pos]
          and t.type = 'in' and t.reason is null and t.operation_id is null
          and t.reversal_of is null and not t.undone and t.quantity = units
          and t.created_at = p_occurred_at and t.product_id is not distinct from line.product_id
          and t.location_id is not distinct from line.location_id
          and f.added_by = actor_id and f.created_at = p_occurred_at
          and f.name = line.item_name and f.unit = line.unit
          and f.product_id is not distinct from line.product_id
          and f.package_size is not distinct from line.package_size * 1000
          and f.package_size_unit is not distinct from line.package_size_unit
          and s.checked_at is not null and s.deleted_at is not null
          and s.name = line.item_name and s.unit = line.unit
          and s.product_id is not distinct from line.product_id
          and s.package_size is not distinct from line.package_size
          and s.package_size_unit is not distinct from line.package_size_unit
      ) then
        raise exception using errcode = '22023', message = 'shopping_history_import_mismatch';
      end if;
    else
      -- Die Listenposition muss auch bei einem Offline-Abschluss zuerst synchronisiert sein.
      update public.shopping_list_items
         set deleted_at = now()
       where id = line.shopping_item_id and household_id = p_household_id
         and checked_at is not null and deleted_at is null
         and name = line.item_name and unit = line.unit
         and product_id is not distinct from line.product_id
         and package_size is not distinct from line.package_size
         and package_size_unit is not distinct from line.package_size_unit;
      if not found then
        raise exception using errcode = '23505', message = 'shopping_history_source_conflict';
      end if;
      insert into public.fridge_items (
        id, household_id, location_id, product_id, name, quantity, unit, expiry_date,
        added_by, created_at, package_size, package_size_unit, expiry_user_set
      ) values (
        p_inventory_item_ids[pos], p_household_id, line.location_id, line.product_id,
        line.item_name, units, line.unit, line.expiry_date, actor_id, p_occurred_at,
        line.package_size * 1000, line.package_size_unit, line.expiry_date is not null
      );
      insert into public.transactions (
        id, household_id, fridge_item_id, product_id, actor, type, quantity, location_id, created_at
      ) values (
        p_transfer_leg_ids[pos], p_household_id, p_inventory_item_ids[pos], line.product_id,
        actor_id, 'in', units, line.location_id, p_occurred_at
      );
    end if;
    insert into public.shopping_history (
      id, household_id, completed_by, completed_at, item_name, quantity, unit,
      category_id, category_source, category_classifier_version, product_id, location_kind,
      expiry_date, created_at, shopping_run_id, shopping_item_id, inventory_item_id,
      transaction_id, evidence_id, package_size, package_size_unit, position_index,
      run_state, domain_day, timezone_revision
    ) values (
      line.id, p_household_id, actor_id, p_occurred_at, line.item_name, line.quantity, line.unit,
      line.category_id, line.category_source, line.category_classifier_version, line.product_id,
      line.location_kind, line.expiry_date, p_occurred_at, p_shopping_run_id, line.shopping_item_id,
      p_inventory_item_ids[pos], p_transfer_leg_ids[pos], (p_payload -> 'evidenceIds' ->> (pos-1))::uuid,
      line.package_size, line.package_size_unit, pos-1, 'active', p_domain_day, p_timezone_revision
    );
  end loop;
  update public.shopping_runs set history_digest = digest where id = p_shopping_run_id;
  return result;
end;
$$;

revoke all on function public.apply_shopping_run_with_history(
  uuid, uuid, uuid, text, timestamptz, date, bigint, uuid[], uuid[], jsonb, jsonb
) from public, anon, authenticated, service_role;
grant execute on function public.apply_shopping_run_with_history(
  uuid, uuid, uuid, text, timestamptz, date, bigint, uuid[], uuid[], jsonb, jsonb
) to authenticated;

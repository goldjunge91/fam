SET local check_function_bodies = off;

DROP FUNCTION "public"."consume_fridge_item_quantity"(uuid, uuid, uuid, uuid, uuid, bigint, timestamp WITH time zone);

CREATE TABLE "private"."inventory_consumed_projection_jobs" (
  "household_id" uuid                     NOT NULL,
  "status"       text                     NOT NULL DEFAULT 'pending'::text,
  "attempts"     integer                  NOT NULL DEFAULT 0,
  "last_error"   text,
  "updated_at"   timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "inventory_consumed_projection_jobs_attempts_check" CHECK ((attempts >= 0)),
  CONSTRAINT "inventory_consumed_projection_jobs_pkey" PRIMARY KEY (household_id),
  CONSTRAINT "inventory_consumed_projection_jobs_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'completed'::text])))
);

ALTER TABLE "private"."inventory_consumed_projection_jobs"
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."transactions"
  ADD COLUMN "consume_expiry_date" date;

CREATE OR REPLACE FUNCTION private.fold_inventory_consumed_rescue (
  p_household_id uuid
)
  RETURNS TABLE (
    rescued_count integer,
    plain_count   integer
  )
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION private.project_inventory_consumed_payloads (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION private.record_inventory_consumed_payload()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION private.replay_inventory_consumed_payloads (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.consume_fridge_item_quantity (
  p_operation_id         uuid,
  p_consume_operation_id uuid,
  p_transaction_id       uuid,
  p_item_id              uuid,
  p_household_id         uuid,
  p_delta                bigint,
  p_created_at           timestamp with time zone,
  p_expiry_date          date                     DEFAULT NULL::date
)
  RETURNS uuid
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  current_item public.fridge_items%rowtype;
  existing_transaction public.transactions%rowtype;
  expected_quantity bigint;
begin
  if (select auth.uid()) is null then
    raise exception 'Nicht angemeldet';
  end if;
  if p_operation_id is null
    or p_consume_operation_id is null
    or p_transaction_id is null
    or p_item_id is null
    or p_household_id is null
    or p_created_at is null
    or p_delta is null
    or p_delta >= 0
    or p_operation_id = p_consume_operation_id then
    raise exception 'Consume-Payload ist unvollstaendig oder ungueltig';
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
    if existing_transaction.id is distinct from p_transaction_id
      or existing_transaction.fridge_item_id is distinct from p_item_id
      or existing_transaction.type is distinct from 'out'
      or existing_transaction.quantity is distinct from abs(p_delta)
      or existing_transaction.reason is distinct from 'consume'
      or existing_transaction.consume_operation_id is distinct from p_consume_operation_id
      or existing_transaction.consume_action is distinct from 'consume'
      or existing_transaction.consume_expiry_date is distinct from p_expiry_date then
      raise exception 'Consume-Operation % passt nicht zum vorhandenen Ledger', p_operation_id;
    end if;
    return current_item.id;
  end if;

  if exists (
    select 1
    from public.transactions
    where household_id = p_household_id
      and consume_operation_id = p_consume_operation_id
  ) then
    raise exception 'Consume Operation % wurde bereits verwendet', p_consume_operation_id;
  end if;

  expected_quantity := abs(p_delta);
  if current_item.deleted_at is not null
    or current_item.quantity + p_delta < 0 then
    raise exception 'Verbrauch kann den Bestand nicht unter null senken';
  end if;

  update public.fridge_items
  set quantity = current_item.quantity + p_delta,
      deleted_at = case
        when current_item.quantity + p_delta = 0 then now()
        else null
      end
  where id = p_item_id;

  insert into public.transactions (
    id, operation_id, consume_operation_id, consume_action,
    household_id, fridge_item_id, product_id, actor, type, quantity,
    location_id, reason, previous_expiry_date, consume_expiry_date, notes,
    undone, created_at
  )
  values (
    p_transaction_id, p_operation_id, p_consume_operation_id, 'consume',
    p_household_id, p_item_id, current_item.product_id, (select auth.uid()),
    'out', expected_quantity, current_item.location_id, 'consume', null,
    p_expiry_date, null, false, p_created_at
  );

  return current_item.id;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."consume_fridge_item_quantity"(uuid, uuid, uuid, uuid, uuid, bigint, timestamp WITH time zone, date) FROM PUBLIC, "anon";

ALTER TABLE "private"."inventory_consumed_projection_jobs"
  ADD CONSTRAINT "inventory_consumed_projection_jobs_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."transactions"
  ADD CONSTRAINT "transactions_consume_expiry_only_for_consume" CHECK (((consume_expiry_date IS NULL) OR (consume_action = 'consume'::text)));

CREATE POLICY "inventory_consumed_projection_jobs_deny" ON "private"."inventory_consumed_projection_jobs"
  FOR ALL
  TO PUBLIC
  USING (false)
  WITH CHECK (false);

COMMENT ON FUNCTION "private"."fold_inventory_consumed_rescue"(uuid) IS 'Zaehlt aktive inventory_consumed-Payloads. rescued gilt nur bis 3 Tage vor expiry_date. Kein Join auf fridge_items. Ein committetes Undo ohne spaeteres Redo zaehlt nicht, auch wenn der State-Schreibvorgang fehlschlug. Kein Client-Grant.';

COMMENT ON FUNCTION "private"."replay_inventory_consumed_payloads"(uuid) IS 'Schreibt den Consume-Nachweis aus consume_expiry_date. fridge_items wird nicht gelesen. Redo aendert nur state.';

REVOKE ALL ON FUNCTION "private"."project_inventory_consumed_payloads"(uuid) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."replay_inventory_consumed_payloads"(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."consume_fridge_item_quantity"(uuid, uuid, uuid, uuid, uuid, bigint, timestamp WITH time zone, date) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."consume_fridge_item_quantity"(uuid, uuid, uuid, uuid, uuid, bigint, timestamp WITH time zone, date) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."consume_fridge_item_quantity"(uuid, uuid, uuid, uuid, uuid, bigint, timestamp WITH time zone, date) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."consume_fridge_item_quantity"(uuid, uuid, uuid, uuid, uuid, bigint, timestamp WITH time zone, date) TO "service_role";

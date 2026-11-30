SET local check_function_bodies = off;

CREATE TABLE "private"."inventory_consumed_outcome_payloads" (
  "household_id"         uuid                     NOT NULL,
  "source_completion_id" uuid                     NOT NULL,
  "occurred_at"          timestamp with time zone NOT NULL,
  "payload"              jsonb                    NOT NULL,
  "state"                text                     NOT NULL,
  CONSTRAINT "inventory_consumed_outcome_payloads_payload_object" CHECK ((jsonb_typeof(payload) = 'object'::text)),
  CONSTRAINT "inventory_consumed_outcome_payloads_pkey" PRIMARY KEY (household_id, source_completion_id),
  CONSTRAINT "inventory_consumed_outcome_payloads_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'reversed'::text])))
);

ALTER TABLE "private"."inventory_consumed_outcome_payloads"
  ENABLE ROW LEVEL SECURITY;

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
  ) as qualified;
$function$;

CREATE OR REPLACE FUNCTION private.inventory_consumed_is_rescued (
  p_occurred_at timestamp with time zone,
  p_payload     jsonb
)
  RETURNS boolean
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION private.record_inventory_consumed_payload()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

ALTER TABLE "private"."inventory_consumed_outcome_payloads"
  ADD CONSTRAINT "inventory_consumed_outcome_payloads_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

CREATE TRIGGER transactions_record_inventory_consumed_payload
  AFTER INSERT ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION private.record_inventory_consumed_payload();

CREATE POLICY "inventory_consumed_outcome_payloads_deny" ON "private"."inventory_consumed_outcome_payloads"
  FOR ALL
  TO PUBLIC
  USING (false)
  WITH CHECK (false);

COMMENT ON FUNCTION "private"."fold_inventory_consumed_rescue"(uuid) IS 'Zaehlt aktive inventory_consumed-Payloads. rescued gilt nur bis 3 Tage vor expiry_date. Kein Join auf fridge_items. Kein Client-Grant.';

REVOKE ALL ON FUNCTION "private"."fold_inventory_consumed_rescue"(uuid) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."inventory_consumed_is_rescued"(timestamp WITH time zone, jsonb) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."record_inventory_consumed_payload"() FROM PUBLIC;

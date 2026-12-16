SET local check_function_bodies = off;

DROP POLICY "shopping_history_insert_member" ON "public"."shopping_history";

ALTER TABLE "public"."shopping_history"
  REPLICA IDENTITY FULL;

ALTER TABLE "public"."shopping_history"
  ADD COLUMN "shopping_run_id" uuid;

ALTER TABLE "public"."shopping_history"
  ADD COLUMN "shopping_item_id" uuid;

ALTER TABLE "public"."shopping_history"
  ADD COLUMN "inventory_item_id" uuid;

ALTER TABLE "public"."shopping_history"
  ADD COLUMN "transaction_id" uuid;

ALTER TABLE "public"."shopping_history"
  ADD COLUMN "evidence_id" uuid;

ALTER TABLE "public"."shopping_history"
  ADD COLUMN "package_size" numeric(10,3);

ALTER TABLE "public"."shopping_history"
  ADD COLUMN "package_size_unit" text;

ALTER TABLE "public"."shopping_history"
  ADD COLUMN "position_index" integer;

ALTER TABLE "public"."shopping_history"
  ADD COLUMN "run_state" text;

ALTER TABLE "public"."shopping_history"
  ADD COLUMN "domain_day" date;

ALTER TABLE "public"."shopping_history"
  ADD COLUMN "timezone_revision" bigint;

ALTER TABLE "public"."shopping_history"
  ADD COLUMN "sync_sequence" bigint GENERATED ALWAYS AS IDENTITY NOT NULL;

ALTER TABLE "public"."shopping_runs"
  ADD COLUMN "history_digest" text;

CREATE OR REPLACE FUNCTION public.apply_shopping_run (
  p_operation_id       uuid,
  p_household_id       uuid,
  p_shopping_run_id    uuid,
  p_action             text,
  p_occurred_at        timestamp with time zone,
  p_domain_day         date,
  p_timezone_revision  bigint,
  p_transfer_leg_ids   uuid[],
  p_inventory_item_ids uuid[],
  p_payload            jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
       and h.completed_by = v_run.actor_account_id and h.completed_at = v_run.occurred_at
      join public.transactions original
        on original.household_id = h.household_id and original.id = leg.tx
       and original.fridge_item_id = leg.lot and original.actor = v_run.actor_account_id
       and original.type = 'in' and original.reason is null and original.operation_id is null
       and original.reversal_of is null and not original.undone
       and original.quantity = h.quantity * 1000 and original.product_id is not distinct from h.product_id
      join public.fridge_items item
        on item.household_id = h.household_id and item.id = leg.lot
       and item.added_by = original.actor and item.product_id is not distinct from original.product_id
       and item.location_id is not distinct from original.location_id
       and item.name = h.item_name and item.unit = h.unit and item.expiry_date is not distinct from h.expiry_date
       and item.package_size is not distinct from h.package_size * 1000
       and item.package_size_unit is not distinct from h.package_size_unit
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

  v_result := public.apply_gamification_command(p_operation_id, v_command);
  return v_result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.apply_shopping_run_with_history (
  p_operation_id       uuid,
  p_household_id       uuid,
  p_shopping_run_id    uuid,
  p_action             text,
  p_occurred_at        timestamp with time zone,
  p_domain_day         date,
  p_timezone_revision  bigint,
  p_transfer_leg_ids   uuid[],
  p_inventory_item_ids uuid[],
  p_payload            jsonb,
  p_history            jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  result jsonb;
  actor_id uuid := auth.uid();
  digest text := encode(sha256(convert_to(p_history::text, 'UTF8')), 'hex');
  prior_digest text;
  line record;
  pos integer := 0;
  units bigint;
begin
  if p_action is distinct from 'complete' or jsonb_typeof(p_history) is distinct from 'array'
     or jsonb_array_length(p_history) is distinct from cardinality(p_inventory_item_ids)
     or jsonb_array_length(p_payload -> 'evidenceIds') is distinct from cardinality(p_inventory_item_ids)
  then
    raise exception using errcode = '22023', message = 'shopping_history_invalid';
  end if;

  result := public.apply_shopping_run(
    p_operation_id, p_household_id, p_shopping_run_id, p_action, p_occurred_at, p_domain_day,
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
$function$;

REVOKE ALL
  ON FUNCTION "public"."apply_shopping_run_with_history"(uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, uuid[], uuid[], jsonb, jsonb)
  FROM PUBLIC, "anon", "service_role";

ALTER TABLE "public"."shopping_history"
  ADD CONSTRAINT "shopping_history_run_state_check" CHECK ((run_state = ANY (ARRAY['active'::text, 'reversed'::text])));

CREATE UNIQUE INDEX shopping_history_inventory_idx ON public.shopping_history USING btree (inventory_item_id);

CREATE UNIQUE INDEX shopping_history_source_idx ON public.shopping_history USING btree (household_id, shopping_item_id);

CREATE INDEX shopping_history_sync_idx ON public.shopping_history USING btree (household_id, sync_sequence);

CREATE UNIQUE INDEX shopping_history_transaction_idx ON public.shopping_history USING btree (transaction_id);

CREATE POLICY "shopping_history_insert_member" ON "public"."shopping_history"
  FOR INSERT
  TO "authenticated"
  WITH
    CHECK
    ((( SELECT private.is_household_member(shopping_history.household_id) AS is_household_member) AND (shopping_run_id IS NULL) AND (shopping_item_id IS NULL) AND
    (inventory_item_id IS NULL) AND (transaction_id IS NULL) AND (evidence_id IS NULL) AND (run_state IS NULL)));

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."shopping_history";

COMMENT ON TABLE "public"."shopping_history" IS 'Bestätigte Mengen und aktueller Status abgeschlossener Einkäufe.';

GRANT EXECUTE
  ON FUNCTION "public"."apply_shopping_run_with_history"(uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, uuid[], uuid[], jsonb, jsonb)
  TO "authenticated";

REVOKE ALL ON FUNCTION "public"."apply_shopping_run_with_history"(uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, uuid[], uuid[], jsonb, jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."apply_shopping_run_with_history"(uuid, uuid, uuid, text, timestamp WITH time zone, date, bigint, uuid[], uuid[], jsonb, jsonb) TO "postgres";

REVOKE ALL ON SEQUENCE "public"."shopping_history_sync_sequence_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."shopping_history_sync_sequence_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."shopping_history_sync_sequence_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."shopping_history_sync_sequence_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."shopping_history_sync_sequence_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."shopping_history_sync_sequence_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."shopping_history_sync_sequence_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."shopping_history_sync_sequence_seq" TO "service_role";

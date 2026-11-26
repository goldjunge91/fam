SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.restore_inventory_consume_transaction (
  p_operation_id         uuid,
  p_transaction_id       uuid,
  p_reversal_of          uuid,
  p_consume_operation_id uuid,
  p_item_id              uuid,
  p_household_id         uuid,
  p_created_at           timestamp with time zone
)
  RETURNS uuid
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  original_transaction public.transactions%rowtype;
  undo_transaction public.transactions%rowtype;
  current_item public.fridge_items%rowtype;
  existing_transaction public.transactions%rowtype;
  result_quantity bigint;
begin
  if (select auth.uid()) is null then
    raise exception 'Nicht angemeldet';
  end if;
  if p_operation_id is null
    or p_transaction_id is null
    or p_reversal_of is null
    or p_consume_operation_id is null
    or p_item_id is null
    or p_household_id is null
    or p_created_at is null
    or p_operation_id = p_consume_operation_id then
    raise exception 'Consume-Redo-Payload ist unvollstaendig oder ungueltig';
  end if;

  select * into existing_transaction
  from public.transactions
  where household_id = p_household_id and operation_id = p_operation_id;
  if found then
    if existing_transaction.id is distinct from p_transaction_id
      or existing_transaction.reversal_of is distinct from p_reversal_of
      or existing_transaction.fridge_item_id is distinct from p_item_id
      or existing_transaction.type is distinct from 'out'
      or existing_transaction.reason is distinct from 'consume'
      or existing_transaction.consume_operation_id is distinct from p_consume_operation_id
      or existing_transaction.consume_action is distinct from 'redo' then
      raise exception 'Consume-Redo-Operation % passt nicht zum vorhandenen Ledger', p_operation_id;
    end if;
    return p_item_id;
  end if;

  -- Consume- und Undo-Zeile sind append-only und damit unveraenderlich. Sie
  -- brauchen keinen Zeilen-Lock: Der Item-Lock serialisiert Redo gegen
  -- Undo und andere Bestandszugriffe, und der eindeutige
  -- Source-Aktions-Index verhindert ein zweites Redo zusaetzlich hart. Ein
  -- `for update` hier wuerde zudem das UPDATE-Tabellenrecht erfordern, das
  -- der Append-only-Vertrag bewusst nicht vergibt.
  select * into original_transaction
  from public.transactions
  where household_id = p_household_id
    and fridge_item_id = p_item_id
    and consume_operation_id = p_consume_operation_id
    and consume_action = 'consume';
  if not found then
    raise exception 'Consume-Ursprung wurde nicht gefunden';
  end if;

  select * into undo_transaction
  from public.transactions
  where id = p_reversal_of
    and household_id = p_household_id
    and fridge_item_id = p_item_id
    and reversal_of = original_transaction.id
    and consume_operation_id = p_consume_operation_id
    and consume_action = 'undo';
  if not found then
    raise exception 'Consume-Redo benötigt das bestätigte Consume-Undo';
  end if;
  if undo_transaction.consume_action is distinct from 'undo'
    or undo_transaction.type is distinct from 'in'
    or undo_transaction.quantity is distinct from original_transaction.quantity then
    raise exception 'Consume-Redo benötigt ein unverändertes Consume-Undo';
  end if;

  select * into current_item
  from public.fridge_items
  where id = p_item_id and household_id = p_household_id
  for update;
  if not found
    or current_item.deleted_at is not null
    or current_item.quantity < original_transaction.quantity then
    raise exception 'Der Bestand erlaubt den exakten Consume-Redo nicht';
  end if;
  -- Der Duplikat-Check steht hinter dem Item-Lock: Ein gleichzeitiges Redo
  -- eines zweiten Geraets wartet auf den Lock und wird hier sauber
  -- abgelehnt statt erst am eindeutigen Index zu scheitern.
  if exists (
    select 1
    from public.transactions
    where household_id = p_household_id
      and consume_operation_id = p_consume_operation_id
      and consume_action = 'redo'
  ) then
    raise exception 'Consume Operation % wurde bereits erneut verbraucht', p_consume_operation_id;
  end if;
  if exists (select 1 from public.transactions where id = p_transaction_id) then
    raise exception 'Ledger-ID % ist bereits vergeben', p_transaction_id;
  end if;

  result_quantity := current_item.quantity - original_transaction.quantity;
  update public.fridge_items
  set quantity = result_quantity,
      deleted_at = case when result_quantity = 0 then now() else null end
  where id = p_item_id;

  insert into public.transactions (
    id, operation_id, reversal_of, consume_operation_id, consume_action,
    household_id, fridge_item_id, product_id, actor, type, quantity,
    location_id, reason, previous_expiry_date, notes, undone, created_at
  )
  values (
    p_transaction_id, p_operation_id, p_reversal_of, p_consume_operation_id,
    'redo', p_household_id, p_item_id,
    coalesce(original_transaction.product_id, current_item.product_id),
    (select auth.uid()), 'out', original_transaction.quantity,
    coalesce(current_item.location_id, original_transaction.location_id),
    'consume', null, '[Redo] Erneuter Verbrauch', false, p_created_at
  );

  return current_item.id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.reverse_inventory_consume_transaction (
  p_operation_id            uuid,
  p_reversal_transaction_id uuid,
  p_reversal_of             uuid,
  p_consume_operation_id    uuid,
  p_item_id                 uuid,
  p_household_id            uuid,
  p_created_at              timestamp with time zone
)
  RETURNS uuid
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  original_transaction public.transactions%rowtype;
  current_item public.fridge_items%rowtype;
  existing_transaction public.transactions%rowtype;
  result_quantity bigint;
begin
  if (select auth.uid()) is null then
    raise exception 'Nicht angemeldet';
  end if;
  if p_operation_id is null
    or p_reversal_transaction_id is null
    or p_reversal_of is null
    or p_consume_operation_id is null
    or p_item_id is null
    or p_household_id is null
    or p_created_at is null
    or p_operation_id = p_consume_operation_id then
    raise exception 'Consume-Undo-Payload ist unvollstaendig oder ungueltig';
  end if;

  -- Die Ledgerzeile ist append-only und damit unveraenderlich. Sie braucht
  -- keinen Zeilen-Lock: Der Item-Lock weiter unten serialisiert alle
  -- Schreibzugriffe auf diesen Bestand, und der eindeutige
  -- Source-Aktions-Index verhindert ein zweites Undo zusaetzlich hart. Ein
  -- `for update` hier wuerde zudem das UPDATE-Tabellenrecht erfordern, das
  -- der Append-only-Vertrag bewusst nicht vergibt.
  select * into original_transaction
  from public.transactions
  where id = p_reversal_of and household_id = p_household_id;
  if not found
    or original_transaction.fridge_item_id is distinct from p_item_id
    or original_transaction.type is distinct from 'out'
    or original_transaction.reason is distinct from 'consume'
    or original_transaction.consume_operation_id is distinct from p_consume_operation_id
    or original_transaction.consume_action is distinct from 'consume'
    or original_transaction.quantity <= 0 then
    raise exception 'Consume-Ursprung ist unvollstaendig oder nicht umkehrbar';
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
    if existing_transaction.id is distinct from p_reversal_transaction_id
      or existing_transaction.reversal_of is distinct from p_reversal_of
      or existing_transaction.type is distinct from 'in'
      or existing_transaction.quantity is distinct from original_transaction.quantity
      or existing_transaction.consume_operation_id is distinct from p_consume_operation_id
      or existing_transaction.consume_action is distinct from 'undo' then
      raise exception 'Consume-Undo-Operation % passt nicht zum vorhandenen Ledger', p_operation_id;
    end if;
    return current_item.id;
  end if;

  if exists (
    select 1
    from public.transactions
    where household_id = p_household_id
      and consume_operation_id = p_consume_operation_id
      and consume_action = 'undo'
  ) then
    raise exception 'Consume Operation % wurde bereits rückgängig gemacht', p_consume_operation_id;
  end if;
  if exists (select 1 from public.transactions where id = p_reversal_transaction_id) then
    raise exception 'Ledger-ID % ist bereits vergeben', p_reversal_transaction_id;
  end if;

  if current_item.deleted_at is not null
    and (
      current_item.quantity <> 0
      or original_transaction.sync_sequence is null
      or exists (
        select 1
        from public.transactions later_transaction
        where later_transaction.household_id = p_household_id
          and later_transaction.fridge_item_id = p_item_id
          and later_transaction.sync_sequence > original_transaction.sync_sequence
      )
    ) then
    raise exception 'Consume-Undo ist nach einer zwischenzeitlichen Bestandsänderung nicht sicher';
  end if;

  result_quantity := case
    when current_item.deleted_at is not null then original_transaction.quantity
    else current_item.quantity + original_transaction.quantity
  end;

  update public.fridge_items
  set quantity = result_quantity, deleted_at = null
  where id = p_item_id;

  insert into public.transactions (
    id, operation_id, reversal_of, consume_operation_id, consume_action,
    household_id, fridge_item_id, product_id, actor, type, quantity,
    location_id, reason, previous_expiry_date, notes, undone, created_at
  )
  values (
    p_reversal_transaction_id, p_operation_id, p_reversal_of,
    p_consume_operation_id, 'undo', p_household_id, p_item_id,
    coalesce(original_transaction.product_id, current_item.product_id),
    (select auth.uid()), 'in', original_transaction.quantity,
    coalesce(current_item.location_id, original_transaction.location_id),
    null, null, '[Undone] Gegenbuchung', false, p_created_at
  );

  return current_item.id;
end;
$function$;

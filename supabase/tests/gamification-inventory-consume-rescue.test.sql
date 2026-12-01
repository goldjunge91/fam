-- fam-u733: Rescue-Payload im Verbrauch-Outcome.
\ir helpers.sql

begin;
select no_plan();
select tests.as_postgres();

select tests.create_user(
  'a7330000-0000-4000-8000-000000000001',
  'consume-rescue@example.invalid'
);

insert into public.households (id, name, created_by)
values (
  'c7330000-0000-4000-8000-000000000001',
  'Consume Rescue Household',
  'a7330000-0000-4000-8000-000000000001'
);

insert into public.fridge_items (id, household_id, name, quantity, unit, expiry_date)
values
  (
    'e7330000-0000-4000-8000-000000000001',
    'c7330000-0000-4000-8000-000000000001',
    'Rettung',
    1000,
    'piece',
    '2026-12-31'
  ),
  (
    'e7330000-0000-4000-8000-000000000002',
    'c7330000-0000-4000-8000-000000000001',
    'Lebendes MHD',
    1000,
    'piece',
    '2026-11-30'
  );

select ok(
  not has_function_privilege(
    'authenticated',
    'private.inventory_consumed_is_rescued(timestamptz, jsonb)',
    'execute'
  ),
  'authenticated darf die Rescue-Qualifikation nicht ausfuehren'
);
select ok(
  not has_function_privilege(
    'authenticated',
    'private.fold_inventory_consumed_rescue(uuid)',
    'execute'
  ),
  'authenticated darf den Rescue-Fold nicht ausfuehren'
);
select ok(
  not has_function_privilege(
    'anon',
    'private.fold_inventory_consumed_rescue(uuid)',
    'execute'
  ),
  'anon darf den Rescue-Fold nicht ausfuehren'
);
select ok(
  not has_table_privilege(
    'authenticated',
    'private.inventory_consumed_outcome_payloads',
    'select'
  ),
  'authenticated liest die Consume-Payloads nicht'
);
select ok(
  not has_table_privilege(
    'authenticated',
    'private.inventory_consumed_projection_jobs',
    'select'
  ),
  'authenticated liest die Consume-Projektionsjobs nicht'
);
select ok(
  not has_function_privilege(
    'authenticated',
    'private.replay_inventory_consumed_payloads(uuid)',
    'execute'
  ),
  'authenticated darf den Consume-Nachweis nicht neu schreiben'
);
select ok(
  not has_function_privilege(
    'authenticated',
    'private.project_inventory_consumed_payloads(uuid)',
    'execute'
  ),
  'authenticated darf die Consume-Projektion nicht ausfuehren'
);

select is(
  private.inventory_consumed_is_rescued(
    '2026-11-27 00:00:00.000+00',
    '{"expiry_date":"2026-11-30"}'::jsonb
  ),
  true,
  'Verbrauch genau 3 Tage vor Ablauf ist rescued'
);
select is(
  private.inventory_consumed_is_rescued(
    '2026-11-26 23:59:59.999+00',
    '{"expiry_date":"2026-11-30"}'::jsonb
  ),
  false,
  'Verbrauch 1 ms vor dem 3-Tage-Fenster ist nicht rescued'
);
select is(
  private.inventory_consumed_is_rescued(
    '2026-11-30 23:59:59.999+00',
    '{"expiry_date":"2026-11-30"}'::jsonb
  ),
  true,
  'Verbrauch am Ablauf-Tag ist rescued'
);
select is(
  private.inventory_consumed_is_rescued(
    '2026-12-01 00:00:00.000+00',
    '{"expiry_date":"2026-11-30"}'::jsonb
  ),
  false,
  'Verbrauch nach dem Ablauf-Tag ist nicht rescued'
);
select is(
  private.inventory_consumed_is_rescued(
    '2026-11-27 00:00:00.000987+00',
    '{"expiry_date":"2026-11-30"}'::jsonb
  ),
  true,
  'zusaeztliche Mikrosekunden werden vor dem Vergleich abgeschnitten'
);
select is(
  private.inventory_consumed_is_rescued('2026-11-27 00:00:00+00', '{}'::jsonb),
  false,
  'Payload ohne Datum ist keine Rettung'
);
select is(
  private.inventory_consumed_is_rescued('2026-11-27 00:00:00+00', '{"expiry_date":null}'::jsonb),
  false,
  'Payload mit expiry_date null ist keine Rettung'
);
select lives_ok(
  $$ select private.inventory_consumed_is_rescued(
       '2026-11-27 00:00:00+00',
       '{"expiry_date":"2026-02-31"}'::jsonb
     ) $$,
  'ungueltiges Datum bricht die Qualifikation nicht'
);
select is(
  private.inventory_consumed_is_rescued(
    '2026-11-27 00:00:00+00',
    '{"expiry_date":"2026-02-31"}'::jsonb
  ),
  false,
  'ungueltiges Datum ist keine Rettung'
);
select lives_ok(
  $$ select private.inventory_consumed_is_rescued(null, null) $$,
  'fehlende Argumente brechen die Qualifikation nicht'
);
select is(
  private.inventory_consumed_is_rescued(null, '{"expiry_date":"2026-11-30"}'::jsonb),
  false,
  'fehlendes occurredAt ist keine Rettung'
);

select is(
  (select rescued_count from private.fold_inventory_consumed_rescue('c7330000-0000-4000-8000-000000000001')),
  0,
  'ein Haushalt ohne Verbrauch hat null Rettungen'
);
select is(
  (select plain_count from private.fold_inventory_consumed_rescue('c7330000-0000-4000-8000-000000000001')),
  0,
  'ein Haushalt ohne Verbrauch hat null einfache Verbraeuche'
);

insert into public.transactions (
  id, operation_id, consume_operation_id, consume_action, household_id,
  fridge_item_id, actor, type, quantity, reason, consume_expiry_date, created_at
) values (
  'd7330000-0000-4000-8000-000000000001',
  'b7330000-0000-4000-8000-000000000001',
  'f7330000-0000-4000-8000-000000000001',
  'consume',
  'c7330000-0000-4000-8000-000000000001',
  'e7330000-0000-4000-8000-000000000001',
  'a7330000-0000-4000-8000-000000000001',
  'out',
  1000,
  'consume',
  '2026-11-30',
  '2026-11-27 00:00:00.000+00'
);

select is(
  (
    select payload ->> 'expiry_date'
    from private.inventory_consumed_outcome_payloads
    where source_completion_id = 'f7330000-0000-4000-8000-000000000001'
  ),
  '2026-11-30',
  'der Consume-Insert uebernimmt expiry_date aus der Buchung, nicht aus fridge_items'
);
select is(
  (select rescued_count from private.fold_inventory_consumed_rescue('c7330000-0000-4000-8000-000000000001')),
  1,
  'der Fold qualifiziert den Verbrauch innerhalb von 3 Tagen als rescued'
);

insert into public.transactions (
  id, operation_id, consume_operation_id, consume_action, household_id,
  fridge_item_id, actor, type, quantity, reason, created_at
) values (
  'd7330000-0000-4000-8000-000000000002',
  'b7330000-0000-4000-8000-000000000002',
  'f7330000-0000-4000-8000-000000000002',
  'consume',
  'c7330000-0000-4000-8000-000000000001',
  'e7330000-0000-4000-8000-000000000002',
  'a7330000-0000-4000-8000-000000000001',
  'out',
  1000,
  'consume',
  '2026-11-27 00:00:00+00'
);

select is(
  (
    select payload
    from private.inventory_consumed_outcome_payloads
    where source_completion_id = 'f7330000-0000-4000-8000-000000000002'
  ),
  '{}'::jsonb,
  'ein Consume ohne Datum erzeugt ein leeres Payload, auch wenn der Artikel ein MHD hat'
);
select is(
  (select plain_count from private.fold_inventory_consumed_rescue('c7330000-0000-4000-8000-000000000001')),
  1,
  'ein Payload ohne Datum zaehlt nicht als Rettung'
);
select lives_ok(
  $$ select * from private.fold_inventory_consumed_rescue('c7330000-0000-4000-8000-000000000001') $$,
  'ein altes Payload ohne Datum bricht den Fold nicht'
);

update private.inventory_consumed_outcome_payloads
set payload = '{"expiry_date":"2026-12-04"}'::jsonb
where source_completion_id = 'f7330000-0000-4000-8000-000000000001';

select is(
  (select rescued_count from private.fold_inventory_consumed_rescue('c7330000-0000-4000-8000-000000000001')),
  0,
  'Verbrauch mehr als 3 Tage vor Ablauf ist nicht rescued'
);
select is(
  (select plain_count from private.fold_inventory_consumed_rescue('c7330000-0000-4000-8000-000000000001')),
  2,
  'ein spaeteres MHD bleibt ein normaler Verbrauch'
);

update private.inventory_consumed_outcome_payloads
set payload = '{"expiry_date":"2026-11-30"}'::jsonb
where source_completion_id = 'f7330000-0000-4000-8000-000000000001';

insert into public.transactions (
  id, operation_id, consume_operation_id, consume_action, household_id,
  fridge_item_id, actor, type, quantity, reason, reversal_of, created_at
) values (
  'd7330000-0000-4000-8000-000000000003',
  'b7330000-0000-4000-8000-000000000003',
  'f7330000-0000-4000-8000-000000000001',
  'undo',
  'c7330000-0000-4000-8000-000000000001',
  'e7330000-0000-4000-8000-000000000001',
  'a7330000-0000-4000-8000-000000000001',
  'in',
  1000,
  null,
  'd7330000-0000-4000-8000-000000000001',
  '2026-11-27 01:00:00+00'
);

select is(
  (select rescued_count from private.fold_inventory_consumed_rescue('c7330000-0000-4000-8000-000000000001')),
  0,
  'ein rueckgaengig gemachter Verbrauch zaehlt nicht als Rettung'
);
select is(
  (
    select occurred_at = '2026-11-27 00:00:00+00'::timestamptz
      and payload ->> 'expiry_date' = '2026-11-30'
      and state = 'reversed'
    from private.inventory_consumed_outcome_payloads
    where source_completion_id = 'f7330000-0000-4000-8000-000000000001'
  ),
  true,
  'Undo behaelt Zeitpunkt und Payload und setzt nur reversed'
);

update public.fridge_items
set expiry_date = '2026-01-01'
where id = 'e7330000-0000-4000-8000-000000000001';

insert into public.transactions (
  id, operation_id, consume_operation_id, consume_action, household_id,
  fridge_item_id, actor, type, quantity, reason, reversal_of, created_at
) values (
  'd7330000-0000-4000-8000-000000000004',
  'b7330000-0000-4000-8000-000000000004',
  'f7330000-0000-4000-8000-000000000001',
  'redo',
  'c7330000-0000-4000-8000-000000000001',
  'e7330000-0000-4000-8000-000000000001',
  'a7330000-0000-4000-8000-000000000001',
  'out',
  1000,
  'consume',
  'd7330000-0000-4000-8000-000000000003',
  '2026-12-10 12:00:00+00'
);

select is(
  (
    select occurred_at = '2026-11-27 00:00:00+00'::timestamptz
      and payload ->> 'expiry_date' = '2026-11-30'
      and state = 'active'
    from private.inventory_consumed_outcome_payloads
    where source_completion_id = 'f7330000-0000-4000-8000-000000000001'
  ),
  true,
  'Redo setzt nur active und behaelt Zeitpunkt und Payload'
);
select is(
  (select rescued_count from private.fold_inventory_consumed_rescue('c7330000-0000-4000-8000-000000000001')),
  1,
  'Redo nach dem MHD bleibt eine Rettung des urspruenglichen Verbrauchs'
);

insert into public.transactions (
  id, operation_id, consume_operation_id, consume_action, household_id,
  fridge_item_id, actor, type, quantity, reason, consume_expiry_date, created_at
) values (
  'd7330000-0000-4000-8000-000000000005',
  'b7330000-0000-4000-8000-000000000005',
  'f7330000-0000-4000-8000-000000000005',
  'consume',
  'c7330000-0000-4000-8000-000000000001',
  'e7330000-0000-4000-8000-000000000001',
  'a7330000-0000-4000-8000-000000000001',
  'out',
  1000,
  'consume',
  '2026-11-30',
  '2026-11-27 00:00:00+00'
);

create or replace function private.replay_inventory_consumed_payloads(p_household_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception using errcode = 'P0001', message = 'consume_payload_boom';
end;
$$;

insert into public.transactions (
  id, operation_id, consume_operation_id, consume_action, household_id,
  fridge_item_id, actor, type, quantity, reversal_of, created_at
) values (
  'd7330000-0000-4000-8000-000000000006',
  'b7330000-0000-4000-8000-000000000006',
  'f7330000-0000-4000-8000-000000000005',
  'undo',
  'c7330000-0000-4000-8000-000000000001',
  'e7330000-0000-4000-8000-000000000001',
  'a7330000-0000-4000-8000-000000000001',
  'in',
  1000,
  'd7330000-0000-4000-8000-000000000005',
  '2026-11-27 02:00:00+00'
);

select is(
  (
    select count(*)::integer
    from public.transactions
    where id = 'd7330000-0000-4000-8000-000000000006'
  ),
  1,
  'ein Projektionsfehler laesst die Undo-Buchung stehen'
);
select is(
  (
    select state
    from private.inventory_consumed_outcome_payloads
    where source_completion_id = 'f7330000-0000-4000-8000-000000000005'
  ),
  'active',
  'der fehlgeschlagene State-Schreibvorgang aendert die Zeile nicht'
);
select is(
  (select rescued_count from private.fold_inventory_consumed_rescue('c7330000-0000-4000-8000-000000000001')),
  1,
  'ein fehlgeschlagenes Undo laesst die Rettung nicht aktiv'
);
select is(
  (
    select status || '|' || last_error || '|' || attempts::text
    from private.inventory_consumed_projection_jobs
    where household_id = 'c7330000-0000-4000-8000-000000000001'
  ),
  'pending|consume_payload_boom|1',
  'der Projektionsfehler bleibt im Job stehen'
);

insert into public.transactions (
  id, operation_id, consume_operation_id, consume_action, household_id,
  fridge_item_id, actor, type, quantity, reason, created_at
) values (
  'd7330000-0000-4000-8000-000000000007',
  'b7330000-0000-4000-8000-000000000007',
  'f7330000-0000-4000-8000-000000000007',
  'consume',
  'c7330000-0000-4000-8000-000000000001',
  'e7330000-0000-4000-8000-000000000002',
  'a7330000-0000-4000-8000-000000000001',
  'out',
  1000,
  'consume',
  '2026-11-27 03:00:00+00'
);
select is(
  (
    select attempts
    from private.inventory_consumed_projection_jobs
    where household_id = 'c7330000-0000-4000-8000-000000000001'
  ),
  2,
  'der naechste Consume stoesst die fehlgeschlagene Projektion erneut an'
);

select * from finish();
rollback;

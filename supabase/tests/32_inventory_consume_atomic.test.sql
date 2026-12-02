-- Fachlicher Consume-Vertrag mit stabiler Quelle, Undo, Redo und Delete-Trennung.

begin;
\ir helpers.sql

select plan(39);

select tests.create_user('11111111-1111-1111-1111-111111111111', 'alice@example.com');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'bob@example.com');
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select public.create_household('Consume-Test-Haushalt') as household_id \gset
select tests.as_postgres();
insert into public.household_members (household_id, user_id, role)
values (:'household_id', '22222222-2222-2222-2222-222222222222', 'member');
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select id as location_id
from public.storage_locations
where household_id = :'household_id' and kind = 'fridge'
limit 1 \gset
select id as freezer_location_id
from public.storage_locations
where household_id = :'household_id' and kind = 'freezer'
limit 1 \gset

insert into public.fridge_items (
  id, household_id, location_id, name, quantity, unit, added_by
)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', :'household_id', :'location_id',
  'Consume-Milch', 5000, 'piece', '11111111-1111-1111-1111-111111111111'
);

select public.consume_fridge_item_quantity(
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  :'household_id', -2000, '2026-09-08T10:00:00Z'
) as consumed_id \gset

select is(:'consumed_id'::uuid, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
  'Consume gibt die Bestands-ID zurueck');
select is((select quantity from public.fridge_items where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  3000::bigint, 'Consume aendert die Menge um die positive Verbrauchsmenge');
select set_eq(
  $$ select operation_id::text, consume_operation_id::text, consume_action, type, quantity, reason
       from public.transactions
      where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' $$,
  $$ values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'consume', 'out', 2000::bigint, 'consume') $$,
  'Consume schreibt beide IDs, Aktion und Reason'
);

select public.consume_fridge_item_quantity(
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  :'household_id', -2000, '2026-09-08T10:00:00Z'
);
select is((select count(*)::int from public.transactions where consume_operation_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  1, 'Consume-Retry dupliziert keine fachliche Quelle');

select throws_ok(
  format(
    $$ select public.consume_fridge_item_quantity(
      '12121212-1212-4121-8121-121212121212',
      '13131313-1313-4131-8131-131313131313',
      '14141414-1414-4141-8141-141414141414',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      %L, -4000, '2026-09-08T10:00:30Z'
    ) $$,
    :'household_id'
  ),
  'P0001', 'Verbrauch kann den Bestand nicht unter null senken',
  'ein fehlgeschlagener Consume-Commit schreibt keinen negativen Bestand'
);
select is((select quantity from public.fridge_items where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  3000::bigint, 'ein fehlgeschlagener Consume-Commit laesst die Menge unveraendert');
select is((select count(*)::int from public.transactions
  where consume_operation_id = '13131313-1313-4131-8131-131313131313'),
  0, 'ein fehlgeschlagener Consume-Commit schreibt keine Consume-Quelle');

select tests.authenticate_as('22222222-2222-2222-2222-222222222222');
select public.consume_fridge_item_quantity(
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  :'household_id', -2000, '2026-09-08T10:00:00Z'
);
select is((select count(*)::int from public.transactions
  where consume_operation_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  1, 'ein zweites Geraet uebernimmt denselben Consume-Retry ohne Duplikat');
-- Ein zweites Geraet, das denselben fachlichen Verbrauch mit einem neuen
-- technischen Paar (Operation ID und Ledger-ID) erneut hochlaedt, behaelt
-- die Consume Operation ID. Der Server lehnt die zweite technische
-- Schreiboperation fuer dieselbe logische Quelle ab.
select throws_ok(
  format(
    $$ select public.consume_fridge_item_quantity(
      '15151515-1515-4151-8151-151515151515',
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      '17171717-1717-4171-8171-171717171717',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      %L, -2000, '2026-09-08T10:00:01Z'
    ) $$,
    :'household_id'
  ),
  'P0001', null,
  'ein zweites technisches Consume-Paar erzeugt keine zweite Quelle'
);
select is((select count(*)::int from public.transactions
  where consume_operation_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  1, 'parallele Consume-Versuche behalten genau eine fachliche Quelle');
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

select public.reverse_inventory_consume_transaction(
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  'ffffffff-ffff-4fff-8fff-ffffffffffff',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  :'household_id', '2026-09-08T10:01:00Z'
);
select is((select quantity from public.fridge_items where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  5000::bigint, 'Consume-Undo counterbucht die exakte Menge');
select is((select consume_action from public.transactions where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'),
  'undo', 'Consume-Undo schreibt die Reversal-Aktion');

select public.restore_inventory_consume_transaction(
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  'ffffffff-ffff-4fff-8fff-ffffffffffff',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  :'household_id', '2026-09-08T10:02:00Z'
);
select is((select quantity from public.fridge_items where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  3000::bigint, 'Consume-Redo verbraucht exakt die ursprüngliche Menge');
select is((select consume_action from public.transactions where id = '22222222-2222-4222-8222-222222222222'),
  'redo', 'Consume-Redo schreibt eine eigene Restore-Aktion');
select is((select count(*)::int from public.transactions where consume_operation_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  3, 'Consume, Undo und Redo behalten genau eine Quelle');

select public.adjust_fridge_item_quantity(
  '66666666-6666-4666-8666-666666666666',
  '77777777-7777-4777-8777-777777777777',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  :'household_id', -500, '2026-09-08T10:03:00Z'
);
select is((select quantity from public.fridge_items where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  2500::bigint, 'ein generisches out aendert den Bestand ohne Consume-Provenienz');
select is((select count(*)::int from public.transactions
  where id = '77777777-7777-4777-8777-777777777777'
    and type = 'out' and reason is null
    and consume_operation_id is null and consume_action is null),
  1, 'out ohne consume erzeugt keinen qualifizierenden Nachweis');

select public.adjust_fridge_item_quantity(
  '88888888-8888-4888-8888-888888888888',
  '99999999-9999-4999-8999-999999999999',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  :'household_id', 500, '2026-09-08T10:04:00Z'
);
select is((select quantity from public.fridge_items where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  3000::bigint, 'Inbound stock bleibt eine normale Zugangsbuchung');
select is((select count(*)::int from public.transactions
  where id = '99999999-9999-4999-8999-999999999999'
    and type = 'in' and reason is null
    and consume_operation_id is null and consume_action is null),
  1, 'Inbound stock erzeugt keine Consume-Provenienz');

select public.correct_fridge_item_quantity(
  '24242424-2424-4242-8242-242424242424',
  '25252525-2525-4252-8252-252525252525',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  :'household_id', 3000, 2800, '2026-09-08T10:05:00Z'
);
select is((select quantity from public.fridge_items where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  2800::bigint, 'eine Mengenkorrektur schreibt nur die fachlich neue Menge');
select is((select count(*)::int from public.transactions
  where id = '25252525-2525-4252-8252-252525252525'
    and notes = '[Manual correction]' and reason is null
    and consume_operation_id is null and consume_action is null),
  1, 'eine Korrektur erzeugt keinen Consume-Nachweis');

select public.consume_fridge_item_quantity(
  '26262626-2626-4262-8262-262626262626',
  '27272727-2727-4272-8272-272727272727',
  '28282828-2828-4282-8282-282828282828',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  :'household_id', -500, '2026-09-08T10:05:30Z'
);
select is((select quantity from public.fridge_items where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  2300::bigint, 'ein spaeterer echter Consume bucht die neue Menge');
select is((select count(*)::int from public.transactions
  where consume_operation_id = '27272727-2727-4272-8272-272727272727'
    and consume_action = 'consume'),
  1, 'ein spaeterer echter Consume erhaelt eine neue Consume Operation ID');

insert into public.fridge_items (
  id, household_id, location_id, name, quantity, unit, added_by
)
values (
  '34343434-3434-4343-8343-343434343434', :'household_id', :'location_id',
  'Move-Milch', 1000, 'piece', '11111111-1111-1111-1111-111111111111'
);
select public.move_fridge_item(
  '35353535-3535-4353-8353-353535353535',
  '34343434-3434-4343-8343-343434343434',
  :'household_id', :'location_id', :'freezer_location_id', 1000,
  '36363636-3636-4363-8363-363636363636',
  '37373737-3737-4373-8373-373737373737',
  '2026-09-08T10:06:00Z'
);
select is((select location_id from public.fridge_items where id = '34343434-3434-4343-8343-343434343434'),
  :'freezer_location_id'::uuid, 'Move aendert nur den Lagerort');
select is((select count(*)::int from public.transactions
  where operation_id = '35353535-3535-4353-8353-353535353535'),
  2, 'Move schreibt seine zwei Ledger-Legs');
select is((select count(*)::int from public.transactions
  where operation_id = '35353535-3535-4353-8353-353535353535'
    and reason is null and consume_operation_id is null and consume_action is null),
  2, 'Move erzeugt keine Consume-Provenienz');

insert into public.fridge_items (
  id, household_id, location_id, name, quantity, unit, added_by
)
values (
  '38383838-3838-4383-8383-383838383838', :'household_id', :'location_id',
  'Open-Milch', 2000, 'piece', '11111111-1111-1111-1111-111111111111'
);
select public.split_fridge_item_open(
  '40404040-4040-4404-8404-404040404040',
  '38383838-3838-4383-8383-383838383838',
  '39393939-3939-4393-8393-393939393939',
  :'household_id', 2000, 500, '2026-09-08T10:07:00Z', '2026-09-10', true,
  '2026-09-08T10:07:00Z'
);
select is((select count(*)::int from public.transactions
  where id = '40404040-4040-4404-8404-404040404040'
    and type = 'open' and reason is null
    and consume_operation_id is null and consume_action is null),
  1, 'Open erzeugt keinen Consume-Nachweis');

insert into public.fridge_items (
  id, household_id, location_id, name, quantity, unit, added_by
)
values (
  '41414141-4141-4414-8414-414141414141', :'household_id', :'location_id',
  'Waste-Milch', 1000, 'piece', '11111111-1111-1111-1111-111111111111'
);
update public.fridge_items
set quantity = 0, deleted_at = now()
where id = '41414141-4141-4414-8414-414141414141';
insert into public.transactions (
  id, household_id, fridge_item_id, actor, type, quantity, location_id,
  reason, notes, created_at
)
values (
  '42424242-4242-4424-8424-424242424242', :'household_id',
  '41414141-4141-4414-8414-414141414141', '11111111-1111-1111-1111-111111111111',
  'waste', 1000, :'location_id', 'spoiled', null, '2026-09-08T10:08:00Z'
);
select is((select count(*)::int from public.transactions
  where id = '42424242-4242-4424-8424-424242424242'
    and type = 'waste' and reason = 'spoiled'
    and consume_operation_id is null and consume_action is null),
  1, 'Waste erzeugt keinen Consume-Nachweis');

insert into public.fridge_items (
  id, household_id, location_id, name, quantity, unit, added_by
)
values (
  '33333333-3333-4333-8333-333333333333', :'household_id', :'location_id',
  'Delete-Milch', 1000, 'piece', '11111111-1111-1111-1111-111111111111'
);
select public.delete_fridge_item_quantity(
  '44444444-4444-4444-8444-444444444444',
  '55555555-5555-4555-8555-555555555555',
  '33333333-3333-4333-8333-333333333333',
  :'household_id', '2026-09-08T10:03:00Z'
);
select is((select reason from public.transactions where id = '55555555-5555-4555-8555-555555555555'),
  'delete', 'Delete traegt einen eigenen nicht qualifizierenden Reason');
select is((select count(*)::int from public.transactions
  where id = '55555555-5555-4555-8555-555555555555' and consume_operation_id is null),
  1, 'Delete traegt keine Consume Operation ID');

-- F-01: Ein nachfolgender Delete darf Consume-Undo nicht als sichere
-- Vollwiederherstellung eines unbekannten Restbestands behandeln.
insert into public.fridge_items (
  id, household_id, location_id, name, quantity, unit, added_by
)
values (
  '45454545-4545-4454-8454-454545454545', :'household_id', :'location_id',
  'Undo-Delete-Milch', 5000, 'piece', '11111111-1111-1111-1111-111111111111'
);
select public.consume_fridge_item_quantity(
  '45454545-4545-4454-8454-454545454541',
  '45454545-4545-4454-8454-454545454542',
  '45454545-4545-4454-8454-454545454543',
  '45454545-4545-4454-8454-454545454545',
  :'household_id', -2000, '2026-09-08T10:09:00Z'
);
select public.delete_fridge_item_quantity(
  '45454545-4545-4454-8454-454545454546',
  '45454545-4545-4454-8454-454545454547',
  '45454545-4545-4454-8454-454545454545',
  :'household_id', '2026-09-08T10:10:00Z'
);
select throws_ok(
  format(
    $$ select public.reverse_inventory_consume_transaction(
      '45454545-4545-4454-8454-454545454548',
      '45454545-4545-4454-8454-454545454549',
      '45454545-4545-4454-8454-454545454543',
      '45454545-4545-4454-8454-454545454542',
      '45454545-4545-4454-8454-454545454545',
      %L, '2026-09-08T10:11:00Z'
    ) $$,
    :'household_id'
  ),
  'P0001', null,
  'Consume-Undo lehnt einen spaeter geloeschten Bestand ab'
);
select is((select quantity from public.fridge_items where id = '45454545-4545-4454-8454-454545454545'),
  0::bigint, 'abgelehnter Delete-Undo veraendert die Restmenge nicht');
select is((select count(*)::int from public.transactions
  where consume_operation_id = '45454545-4545-4454-8454-454545454542'
    and consume_action = 'undo'),
  0, 'abgelehnter Delete-Undo schreibt keine Gegenbuchung');

-- F-01 gilt auch fuer Waste, der einen Bestand nach dem Consume als Tombstone
-- markiert und damit den letzten bekannten Restbestand verbergen kann.
insert into public.fridge_items (
  id, household_id, location_id, name, quantity, unit, added_by
)
values (
  '46464646-4646-4464-8464-464646464646', :'household_id', :'location_id',
  'Undo-Waste-Milch', 5000, 'piece', '11111111-1111-1111-1111-111111111111'
);
select public.consume_fridge_item_quantity(
  '46464646-4646-4464-8464-464646464641',
  '46464646-4646-4464-8464-464646464642',
  '46464646-4646-4464-8464-464646464643',
  '46464646-4646-4464-8464-464646464646',
  :'household_id', -2000, '2026-09-08T10:12:00Z'
);
update public.fridge_items
set quantity = 0, deleted_at = now()
where id = '46464646-4646-4464-8464-464646464646';
insert into public.transactions (
  id, household_id, fridge_item_id, actor, type, quantity, location_id,
  reason, notes, created_at
)
values (
  '46464646-4646-4464-8464-464646464647', :'household_id',
  '46464646-4646-4464-8464-464646464646', '11111111-1111-1111-1111-111111111111',
  'waste', 3000, :'location_id', 'spoiled', null, '2026-09-08T10:13:00Z'
);
select throws_ok(
  format(
    $$ select public.reverse_inventory_consume_transaction(
      '46464646-4646-4464-8464-464646464648',
      '46464646-4646-4464-8464-464646464649',
      '46464646-4646-4464-8464-464646464643',
      '46464646-4646-4464-8464-464646464642',
      '46464646-4646-4464-8464-464646464646',
      %L, '2026-09-08T10:14:00Z'
    ) $$,
    :'household_id'
  ),
  'P0001', null,
  'Consume-Undo lehnt einen spaeter verworfenen Bestand ab'
);
select is((select quantity from public.fridge_items where id = '46464646-4646-4464-8464-464646464646'),
  0::bigint, 'abgelehnter Waste-Undo veraendert die Restmenge nicht');
select is((select count(*)::int from public.transactions
  where consume_operation_id = '46464646-4646-4464-8464-464646464642'
    and consume_action = 'undo'),
  0, 'abgelehnter Waste-Undo schreibt keine Gegenbuchung');

-- F-02: Ein strukturell gueltiges, aber falsch grosses Undo darf nicht als
-- Redo-Bestaetigung akzeptiert werden.
insert into public.fridge_items (
  id, household_id, location_id, name, quantity, unit, added_by
)
values (
  '47474747-4747-4474-8474-474747474747', :'household_id', :'location_id',
  'Redo-Milch', 5000, 'piece', '11111111-1111-1111-1111-111111111111'
);
select public.consume_fridge_item_quantity(
  '47474747-4747-4474-8474-474747474741',
  '47474747-4747-4474-8474-474747474742',
  '47474747-4747-4474-8474-474747474743',
  '47474747-4747-4474-8474-474747474747',
  :'household_id', -3000, '2026-09-08T10:15:00Z'
);
insert into public.transactions (
  id, operation_id, reversal_of, consume_operation_id, consume_action,
  household_id, fridge_item_id, actor, type, quantity, location_id,
  reason, notes, undone, created_at
)
values (
  '47474747-4747-4474-8474-474747474744',
  '47474747-4747-4474-8474-474747474745',
  '47474747-4747-4474-8474-474747474743',
  '47474747-4747-4474-8474-474747474742', 'undo',
  :'household_id', '47474747-4747-4474-8474-474747474747',
  '11111111-1111-1111-1111-111111111111', 'in', 1000, :'location_id',
  null, '[Undone] Gegenbuchung', false, '2026-09-08T10:16:00Z'
);
select throws_ok(
  format(
    $$ select public.restore_inventory_consume_transaction(
      '47474747-4747-4474-8474-474747474746',
      '47474747-4747-4474-8474-474747474748',
      '47474747-4747-4474-8474-474747474744',
      '47474747-4747-4474-8474-474747474742',
      '47474747-4747-4474-8474-474747474747',
      %L, '2026-09-08T10:17:00Z'
    ) $$,
    :'household_id'
  ),
  'P0001', null,
  'Consume-Redo lehnt ein Undo mit falscher Menge ab'
);
select is((select quantity from public.fridge_items where id = '47474747-4747-4474-8474-474747474747'),
  2000::bigint, 'abgelehntes Redo veraendert die Bestandsmenge nicht');
select is((select count(*)::int from public.transactions
  where consume_operation_id = '47474747-4747-4474-8474-474747474742'
    and consume_action = 'redo'),
  0, 'abgelehntes Redo schreibt keine neue Consume-Aktion');

select * from finish();
rollback;

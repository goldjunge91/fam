begin;
\ir helpers.sql
select plan(26);

select tests.create_user('a1280000-0000-4000-8000-000000000001', 'history-owner@example.invalid') as actor \gset
select tests.create_user('a1280000-0000-4000-8000-000000000002', 'history-other@example.invalid') as outsider \gset
select tests.create_user('a1280000-0000-4000-8000-000000000003', 'history-member@example.invalid') as member_id \gset
select tests.authenticate_as(:'actor');
select public.create_household('Gemeinsamer Verlauf') as hh \gset
select public.set_gamification_timezone('account', :'actor', 'UTC');
select public.set_gamification_timezone('household', :'hh', 'UTC');
select public.apply_gamification_command(gen_random_uuid(), '{"kind":"personal_participation.enable"}');
select public.apply_gamification_command(gen_random_uuid(),
  jsonb_build_object('kind','household_participation.enable','householdId', :'hh'));
select tests.as_postgres();
insert into public.household_members (household_id, user_id, role) values (:'hh', :'member_id', 'member');

-- Beide Positionen planen je zwei Packungen. Der Haushalt bestätigt jeweils nur eine.
insert into public.shopping_list_items
  (id, household_id, name, quantity, unit, package_size, package_size_unit, checked_at, checked_by)
values
  ('e1280000-0000-4000-8000-000000000001', :'hh', 'Kaffee', 2, 'package', 500, 'g', now(), :'actor'),
  ('e1280000-0000-4000-8000-000000000002', :'hh', 'Kaffee', 2, 'package', 500, 'g', now(), :'actor');

-- Der zweite Versuch enthält zuerst eine neue Position und danach die bereits abgeschlossene.
create temporary table completion on commit drop as
select n, :'hh'::uuid as household, gen_random_uuid() as run, gen_random_uuid() as operation,
       date_trunc('milliseconds',clock_timestamp() + interval '2 seconds') as purchased,
       array(select gen_random_uuid() from generate_series(1,n)) as legs,
       array(select gen_random_uuid() from generate_series(1,n)) as lots,
       array(select gen_random_uuid() from generate_series(1,n)) as evidence,
       (select jsonb_agg(jsonb_build_object(
          'id', gen_random_uuid(), 'shopping_item_id', id, 'item_name', name,
          'quantity', 1, 'unit', unit, 'package_size', package_size, 'package_size_unit', package_size_unit
        ) order by id desc)
        from (select * from public.shopping_list_items where household_id = :'hh' order by id limit n) items
       ) as history
from generate_series(1,2) n;
grant select on completion to authenticated;

create function tests.complete_purchase(attempt integer, changed boolean default false)
returns jsonb language sql as $$
  select public.apply_shopping_run_with_history(
    operation, household, run, 'complete', purchased, (purchased at time zone 'UTC')::date, 1, legs, lots,
    jsonb_build_object('shoppingRunId',run, 'inventoryItemIds',lots, 'transferLegIds',legs, 'evidenceIds',evidence),
    case when changed then jsonb_set(history,'{0,quantity}','2') else history end
  ) from pg_temp.completion where n = attempt
$$;

select tests.authenticate_as(:'outsider');
select throws_ok($$ select tests.complete_purchase(1) $$, '42501', 'shopping_run_membership_required',
  'Fremder Account darf keinen Einkauf abschließen');

select tests.authenticate_as(:'actor');
select lives_ok($$ select tests.complete_purchase(1) $$, 'Abschluss erstellt Verlauf, Bestand und Zugang');
select lives_ok($$ select tests.complete_purchase(1) $$, 'Identischer Wiederholungsversuch gelingt');
select throws_ok($$ select tests.complete_purchase(1, true) $$, '23505', 'shopping_history_payload_mismatch',
  'Geänderte Bestätigung mit derselben Operations-ID scheitert');
select throws_ok($$ select tests.complete_purchase(2) $$, '23505', null,
  'Eine Positions-ID darf nur zu einem Einkaufsabschluss gehören');
select is((select count(*) from public.shopping_list_items where household_id = :'hh'
  and deleted_at is not null), 1::bigint, 'Nur die bestätigte Quellposition verschwindet aus der Liste');
select is((select count(*) from public.shopping_list_items where household_id = :'hh'
  and deleted_at is null), 1::bigint, 'Der gescheiterte gemeinsame Abschluss lässt die andere Position offen');

select tests.authenticate_as(:'member_id');
select is((select count(*) from public.shopping_history where household_id = :'hh'), 1::bigint,
  'Das zweite Mitglied sieht nur die erfolgreich bestätigte Position');
select ok((select h.quantity = 1 and h.unit = 'package' and h.package_size = 500 and h.package_size_unit = 'g'
    and h.completed_by = :'actor' and h.completed_at = c.purchased and h.run_state = 'active'
    and h.shopping_item_id = 'e1280000-0000-4000-8000-000000000001' and h.position_index = 0
    and h.transaction_id = c.legs[1] and h.inventory_item_id = c.lots[1] and h.evidence_id = c.evidence[1]
  from public.shopping_history h join completion c on c.run = h.shopping_run_id where c.n = 1),
  'Verlauf enthält bestätigte Menge und alle Positionsbezüge');
select is((select count(*) from public.fridge_items where household_id = :'hh'), 1::bigint,
  'Weder Wiederholung noch Teilfehler erzeugt weitere Lose');
select ok((select f.quantity = 1000 and f.unit = 'package' and f.package_size = 500000 and f.package_size_unit = 'g'
  from public.fridge_items f join completion c on f.id = c.lots[1] where c.n = 1),
  'Bestand enthält eine Packung mit 500 g in Tausendsteln');
select is((select count(*) from public.transactions where household_id = :'hh'), 1::bigint,
  'Kein doppelter oder teilweiser Zugang');
select ok((select t.type = 'in' and t.quantity = 1000 and t.fridge_item_id = c.lots[1]
  from public.transactions t join completion c on t.id = c.legs[1] where c.n = 1),
  'Die Buchung verweist auf das bestätigte Los');
select is((select count(*) from public.shopping_runs where household_id = :'hh'), 1::bigint,
  'Der zweite Vorgang bleibt nach dem Konflikt vollständig aus');

select tests.authenticate_as(:'outsider');
select is((select count(*) from public.shopping_history where household_id = :'hh'), 0::bigint,
  'Fremder Account sieht keine Historie');
select tests.as_postgres();
select is((select count(*) from public.gamification_source_outcomes o join completion c
  on o.source_completion_id = c.run where o.state = 'active'), 1::bigint,
  'Nur eine aktive Belohnungsquelle');
select is((select count(*) from public.gamification_command_results r join completion c
  on r.operation_id = c.operation where c.n = 2), 0::bigint,
  'Auch das Operationsergebnis des fehlgeschlagenen Vorgangs entfällt');
-- Altbestand mit bereits verbuchtem Zugang und später reduziertem Vorrat.
update public.shopping_list_items set deleted_at=now() where id='e1280000-0000-4000-8000-000000000002';
insert into public.fridge_items(id,household_id,name,quantity,unit,package_size,package_size_unit,added_by,created_at)
  select lots[1],household,'Kaffee',400,'package',500000,'g',:'actor',purchased from completion where n=2;
insert into public.transactions(id,household_id,fridge_item_id,actor,type,quantity,created_at)
  select legs[1],household,lots[1],:'actor','in',1000,purchased from completion where n=2;
create function tests.import_purchase(changed boolean default false)
returns jsonb language sql as $$
  select public.apply_shopping_run_with_history(
    operation,household,run,'import',purchased,(purchased at time zone 'UTC')::date,1,legs[1:1],lots[1:1],
    jsonb_build_object('shoppingRunId',run,'inventoryItemIds',lots[1:1],'transferLegIds',legs[1:1],'evidenceIds',evidence[1:1]),
    jsonb_build_array(case when changed then jsonb_set(history->0,'{quantity}','2') else history->0 end)
  ) from pg_temp.completion where n=2
$$;
select tests.authenticate_as(:'member_id');
select throws_ok($$ select tests.import_purchase() $$,'22023','shopping_history_import_mismatch',
  'Kein Import fremder Buchungen im selben Haushalt');
select tests.authenticate_as(:'actor');
select throws_ok($$ select tests.import_purchase(true) $$,'22023','shopping_history_import_mismatch',
  'Keine Übernahme der abweichenden Planmenge');
select is((select count(*) from public.shopping_runs where household_id=:'hh'),1::bigint,
  'Eine Abweichung hinterlässt keinen weiteren Abschluss');
select lives_ok($$ select tests.import_purchase() $$,'Fehlender Abschluss lässt sich aus dem belegten Zugang wiederherstellen');
select lives_ok($$ select tests.import_purchase() $$,'Erneuter Import bleibt ohne weitere Wirkung');
select is((select count(*) from public.transactions where household_id=:'hh'),2::bigint,
  'Der Import bucht keinen neuen Zugang');
select is((select quantity::bigint from public.fridge_items f join completion c on f.id=c.lots[1] where n=2),
  400::bigint,'Der heutige Restbestand bleibt unverändert');
select tests.authenticate_as(:'member_id');
select is((select count(*) from public.shopping_history where household_id=:'hh'),2::bigint,
  'Das zweite Mitglied sieht beide Positionen');
select is((select count(*) from public.shopping_runs where household_id=:'hh'),2::bigint,
  'Das zweite Mitglied sieht beide Abschlüsse');
select * from finish();
rollback;

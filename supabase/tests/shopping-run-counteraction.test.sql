begin;
\ir helpers.sql
select plan(23);

select tests.create_user('a1210000-0000-4000-8000-000000000001', 'run-owner@example.invalid') as actor \gset
select tests.create_user('a1210000-0000-4000-8000-000000000002', 'run-outsider@example.invalid') as outsider \gset
select tests.authenticate_as(:'actor');
select public.create_household('Einkaufsverlauf') as hh \gset
select public.set_gamification_timezone('account', :'actor', 'UTC');
select public.set_gamification_timezone('household', :'hh', 'UTC');
select public.apply_gamification_command(gen_random_uuid(), '{"kind":"personal_participation.enable"}');
select public.apply_gamification_command(gen_random_uuid(),
  jsonb_build_object('kind','household_participation.enable','householdId', :'hh'));
select tests.as_postgres();

-- Die Belege sind absichtlich anders sortiert als die Positionen.
create temporary table purchase on commit drop as
select :'hh'::uuid as household, :'actor'::uuid as actor, gen_random_uuid() as run,
       date_trunc('milliseconds',clock_timestamp() + interval '2 seconds') as purchased,
       array[gen_random_uuid(),gen_random_uuid()] as lots,
       array[gen_random_uuid(),gen_random_uuid()] as legs,
       array['e1210000-0000-4000-8000-000000000002','e1210000-0000-4000-8000-000000000001']::uuid[] as evidence;
grant select on purchase to authenticated;

create function tests.purchase_action(action text, op uuid, wrong_order boolean default false)
returns jsonb language sql as $$
  select public.apply_shopping_run(
    op, household, run, action, purchased, (purchased at time zone 'UTC')::date, 1, legs, lots,
    jsonb_build_object('shoppingRunId',run, 'inventoryItemIds',lots, 'transferLegIds',legs,
      'evidenceIds',case when wrong_order then array[evidence[2], evidence[1]] else evidence end)
  ) from pg_temp.purchase
$$;

insert into public.fridge_items (id, household_id, name, added_by, quantity, unit, created_at)
select lots[i], household, 'Brot', actor, 1000*i, 'piece', purchased from purchase, generate_series(1,2) i;
insert into public.transactions (id, household_id, fridge_item_id, actor, type, quantity, created_at)
select legs[i], household, lots[i], actor, 'in', 1000*i, purchased from purchase, generate_series(1,2) i;

select tests.authenticate_as(:'actor');
select tests.purchase_action('complete',gen_random_uuid());
select tests.as_postgres();
insert into public.shopping_history (
  household_id, completed_by, completed_at, item_name, quantity, unit, shopping_run_id, run_state,
  transaction_id, inventory_item_id, shopping_item_id, evidence_id
)
select household, actor, purchased, 'Brot', i, 'piece', run, 'active',
       legs[i], lots[i], gen_random_uuid(), evidence[i]
from purchase, generate_series(1,2) i;

select tests.authenticate_as(:'outsider');
select throws_ok($$ select tests.purchase_action('reverse', gen_random_uuid()) $$,
  '42501','shopping_run_membership_required','Fremder Haushalt darf keinen Einkauf stornieren');
select tests.authenticate_as(:'actor');
select throws_ok($$ select tests.purchase_action('reverse', gen_random_uuid(), true) $$,
  '22023','shopping_run_evidence_mismatch','Geänderte Belegreihenfolge bleibt gesperrt');
select tests.as_postgres();
insert into public.household_members (household_id, user_id, role) values (:'hh', :'outsider', 'member');
select tests.authenticate_as(:'outsider');
select lives_ok($$ select tests.purchase_action('reverse','d1210000-0000-4000-8000-000000000001') $$,
  'Neues Mitglied darf einen älteren Einkauf zurücknehmen');
select tests.purchase_action('reverse','d1210000-0000-4000-8000-000000000001');
select tests.as_postgres();
select is((select count(*) from public.gamification_personal_contributions c
  join public.gamification_xp_grants g on g.contribution_id = c.id
  where c.owner_account_id = :'actor' and c.state = 'reversed' and g.state = 'neutralized'),
  1::bigint, 'Rücknahme neutralisiert die Punkte des ursprünglichen Mitglieds');
select tests.authenticate_as(:'outsider');
select is((select count(*) from public.fridge_items where household_id = :'hh'
  and quantity = 0 and deleted_at is not null), 2::bigint,'Beide Lose sind leer und ausgeblendet');
select is((select count(*) from public.transactions where household_id = :'hh'
  and type = 'out' and reversal_of is not null), 2::bigint,'Wiederholung erzeugt keine weiteren Abgänge');
select is((select count(*) from public.shopping_history where household_id = :'hh'
  and run_state = 'reversed'), 2::bigint,'Beide Positionen bleiben als storniert erhalten');
select throws_ok($$ select tests.purchase_action('reverse', gen_random_uuid()) $$,
  '22023','shopping_run_invalid_transition','Zweiter Storno mit neuer ID scheitert');

select lives_ok($$ select tests.purchase_action('restore','d1210000-0000-4000-8000-000000000002') $$,
  'Neues Mitglied darf einen älteren Einkauf wiederherstellen');
select tests.purchase_action('restore','d1210000-0000-4000-8000-000000000002');
select is((select sum(quantity) from public.fridge_items where household_id = :'hh'
  and deleted_at is null), 3000::numeric,'Wiederherstellung erhält die ursprünglichen Mengen');
select is((select count(*) from public.transactions where household_id = :'hh'), 6::bigint,
  'Je Position existieren Zugang, Storno und Wiederherstellung');
select is((select count(*) from public.shopping_history where household_id = :'hh'
  and run_state = 'active'), 2::bigint,'Historie ist wieder aktiv');
select ok((select r.occurred_at = p.purchased and r.actor_account_id = p.actor and r.source_revision = 3
  from public.shopping_runs r join purchase p on r.id = p.run),'Originalzeit und Mitglied bleiben erhalten');
select tests.as_postgres();
select is((select count(*) from public.gamification_source_outcomes o join purchase p
  on o.source_completion_id = p.run where o.state = 'active' and o.source_revision = 3), 1::bigint,
  'Eine aktive Belohnungsquelle trotz Wiederholung');
select is((select array_agg(g.owner_account_id) from public.gamification_xp_grants g
  join public.gamification_personal_contributions c on g.contribution_id = c.id
  where c.household_id = :'hh' and g.state = 'active' and c.state = 'active'),
  array[:'actor'::uuid], 'Wiederherstellung vergibt nur die ursprünglichen Punkte');

savepoint before_consumption;
update public.fridge_items set quantity = 1500 where id = (select lots[2] from purchase);
select tests.authenticate_as(:'actor');
select throws_ok($$ select tests.purchase_action('reverse', gen_random_uuid()) $$,
  '22023','shopping_run_inventory_conflict','Teilverbrauch sperrt den ganzen Einkauf');
select is((select sum(quantity) from public.fridge_items where household_id = :'hh'),2500::numeric,
  'Kein Teilstorno und keine Überschreibung des Verbrauchs');
select is((select count(*) from public.transactions where household_id = :'hh'), 6::bigint,
  'Keine zusätzliche Buchung nach Konflikt');
rollback to before_consumption;
update public.household_members set role = 'admin' where user_id = :'outsider';
select tests.authenticate_as(:'actor');
select public.prepare_account_deletion();
select tests.as_postgres();
delete from auth.users where id = :'actor';
select is((select actor_account_id from public.shopping_runs where household_id = :'hh'),
  null::uuid, 'Profilverweis des Einkaufs ist entfernt');
select tests.authenticate_as(:'outsider');
select lives_ok($$ select tests.purchase_action('reverse', gen_random_uuid()) $$,
  'Übriges Mitglied kann anonymisierten Einkauf zurücknehmen');
select lives_ok($$ select tests.purchase_action('restore', gen_random_uuid()) $$,
  'Übriges Mitglied kann anonymisierten Einkauf wiederherstellen');
select tests.as_postgres();
select is((select count(*) from public.gamification_personal_contributions where household_id = :'hh'),
  0::bigint, 'Gelöschte persönliche Beiträge wechseln nicht zum ausführenden Mitglied');
update public.fridge_items set name = 'Anderes Brot' where id = (select lots[1] from purchase);
select tests.authenticate_as(:'outsider');
select throws_ok($$ select tests.purchase_action('reverse', gen_random_uuid()) $$,
  '22023','shopping_run_inventory_conflict','Auch nach Löschung sperren echte Bestandsänderungen den Einkauf');
select * from finish();
rollback;

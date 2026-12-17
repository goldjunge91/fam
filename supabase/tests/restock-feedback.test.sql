begin;
\ir helpers.sql
select plan(16);

select tests.create_user('afa10000-0000-4000-8000-000000000001', 'feedback-owner@example.invalid') as owner_id \gset
select tests.create_user('afa10000-0000-4000-8000-000000000002', 'feedback-member@example.invalid') as member_id \gset
select tests.create_user('afa10000-0000-4000-8000-000000000003', 'feedback-outsider@example.invalid') as outsider_id \gset
select tests.authenticate_as(:'owner_id');
select public.create_household('Vorschläge') as hh \gset
select tests.as_postgres();
insert into public.shopping_runs (
  id, household_id, actor_account_id, completion_operation_id, last_operation_id, state,
  transfer_leg_ids, inventory_item_ids, transfer_leg_count, inventory_item_count, occurred_at, domain_day
) values (
  gen_random_uuid(), :'hh', :'owner_id', gen_random_uuid(), gen_random_uuid(), 'active',
  array[gen_random_uuid()], array[gen_random_uuid()], 1, 1, now(), current_date
) returning id as run_id \gset

select tests.authenticate_as(:'owner_id');
insert into public.restock_feedback (id, household_id, group_key, item_name, decision, cycle_id, revision)
values (gen_random_uuid(), :'hh', 'milk', 'Milch', 'ignore', :'run_id', 0);
select is((select revision from public.restock_feedback), 1::bigint, 'Erste Bestätigung beginnt bei 1');
select throws_ok(format(
  $$ insert into public.restock_feedback (id, household_id, group_key, item_name, decision)
     values (gen_random_uuid(), %L, 'milk', 'Milch', 'hide') $$, :'hh'),
  '23505', null, 'Höchstens eine Entscheidung pro Gruppe');
select throws_ok($$ update public.restock_feedback set group_key = 'bread' $$,
  '22023', 'restock_identity_conflict', 'Gruppe bleibt unverändert');
select throws_ok($$ update public.restock_feedback set cycle_id = gen_random_uuid() $$,
  '22023', 'restock_purchase_missing', 'Unbekannter Einkauf ist kein gültiger Kaufbezug');
select throws_ok($$ update public.restock_feedback set cycle_id = null $$,
  '23514', null, 'Ignorieren braucht einen Kaufbezug');
select throws_ok($$ update public.restock_feedback set decision = 'later' $$,
  '23514', null, 'Aufschub braucht einen Zieltag');
update public.restock_feedback set decision = 'later', until_day = current_date + 3, revision = 1;
select is((select until_day from public.restock_feedback), current_date + 3, 'Zieltag bleibt erhalten');
update public.restock_feedback set decision = 'hide', cycle_id = null, until_day = null, revision = 2;

select tests.as_postgres();
insert into public.household_members (household_id, user_id, role) values (:'hh', :'member_id', 'member');
select tests.authenticate_as(:'member_id');
select is((select decision from public.restock_feedback), 'hide', 'Neues Mitglied sieht die Sperre');
update public.restock_feedback set decision = 'clear', revision = 3;
select is((select revision from public.restock_feedback), 4::bigint, 'Mitglied kann die Sperre aufheben');
select throws_ok($$ delete from public.restock_feedback $$,
  '42501', null, 'Eine Freigabe bleibt als Zeile bestehen');

select tests.authenticate_as(:'owner_id');
with stale as (
  update public.restock_feedback set decision = 'hide', revision = 2 returning decision
)
select is((select decision from stale), 'clear', 'Verspätete Sperre liefert den bestätigten Stand zurück');
update public.restock_feedback set decision = 'hide', revision = 0;
select ok((select decision = 'clear' and revision = 4 from public.restock_feedback),
  'Auch die Wiederholung der Erstanlage überschreibt die Freigabe nicht');

select tests.authenticate_as(:'outsider_id');
select is((select count(*) from public.restock_feedback), 0::bigint, 'Fremder Haushalt sieht keine Entscheidungen');
with changed as (update public.restock_feedback set decision = 'hide' returning id)
select is((select count(*) from changed), 0::bigint, 'Fremder Haushalt kann keine Entscheidung ändern');
select throws_ok(format(
  $$ insert into public.restock_feedback (id, household_id, group_key, item_name, decision)
     values (gen_random_uuid(), %L, 'bread', 'Brot', 'hide') $$, :'hh'),
  '42501', null, 'Fremder Haushalt kann keine Entscheidung anlegen');
select tests.authenticate_as_anon();
select throws_ok($$ select * from public.restock_feedback $$,
  '42501', null, 'Ohne Anmeldung bleibt die Tabelle gesperrt');
select * from finish();
rollback;

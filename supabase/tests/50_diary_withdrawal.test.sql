begin;
\ir helpers.sql

select plan(19);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'diary-owner@example.com');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'diary-legacy@example.com');
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

insert into public.diary_consents(user_id, version, granted)
values (auth.uid(), 1, true);
update public.profiles set birth_date = '1990-01-01', sex = 'female', height_cm = 165,
  weight_kg = 60, activity_level = 'moderate' where id = auth.uid();
update public.diary_consents set granted = false where user_id = auth.uid();

select lives_ok($$update public.profiles set display_name = 'Mara' where id = auth.uid()$$,
  'Widerruf erlaubt Namensaenderungen');
select lives_ok($$update public.profiles set height_cm = height_cm, weight_kg = weight_kg,
  birth_date = birth_date, sex = sex, activity_level = activity_level where id = auth.uid()$$,
  'Widerruf erlaubt unveraenderte Gesundheitswerte');
select lives_ok($$update public.profiles set height_cm = null, weight_kg = null,
  birth_date = null, sex = null, activity_level = null where id = auth.uid()$$,
  'Widerruf erlaubt das Entfernen von Gesundheitswerten');
update public.diary_consents set granted = true where user_id = auth.uid();
update public.profiles set birth_date = '1990-01-01', sex = 'female', height_cm = 165,
  weight_kg = 60, activity_level = 'moderate' where id = auth.uid();
update public.diary_consents set granted = false where user_id = auth.uid();
select throws_ok($$update public.profiles set height_cm = 166 where id = auth.uid()$$,
  '42501', 'diary_consent_withdrawn', 'Widerruf blockiert neue Groesse');
select throws_ok($$update public.profiles set weight_kg = 61 where id = auth.uid()$$,
  '42501', 'diary_consent_withdrawn', 'Widerruf blockiert neues Gewicht');
select throws_ok($$update public.profiles set birth_date = '1991-01-01' where id = auth.uid()$$,
  '42501', 'diary_consent_withdrawn', 'Widerruf blockiert neues Geburtsdatum');
select throws_ok($$update public.profiles set sex = 'male' where id = auth.uid()$$,
  '42501', 'diary_consent_withdrawn', 'Widerruf blockiert neue Berechnungsbasis');
select throws_ok($$update public.profiles set activity_level = 'active' where id = auth.uid()$$,
  '42501', 'diary_consent_withdrawn', 'Widerruf blockiert neue Aktivitaet');

update public.diary_consents set granted = true where user_id = auth.uid();
insert into public.weight_entries(user_id, weight_kg) values (auth.uid(), 60);
insert into public.food_entries(user_id, logged_on, meal_type, quantity, unit, name, kcal)
values (auth.uid(), current_date, 'lunch', 1, 'portion', 'Linsensuppe', 320);
insert into public.user_goals(user_id, goal_type, target_weight_kg) values (auth.uid(), 'maintain', 65);
update public.diary_consents set granted = false where user_id = auth.uid();
select throws_ok($$update public.weight_entries set deleted_at = now(), weight_kg = 61
  where user_id = auth.uid()$$, '42501', 'diary_consent_withdrawn',
  'Loeschung erlaubt keine gleichzeitige Gewichtsaenderung');
select throws_ok($$update public.food_entries set deleted_at = now(), kcal = 321
  where user_id = auth.uid()$$, '42501', 'diary_consent_withdrawn',
  'Loeschung erlaubt keine gleichzeitige Mahlzeitenaenderung');
select throws_ok($$update public.user_goals set deleted_at = now(), target_weight_kg = 66
  where user_id = auth.uid()$$, '42501', 'diary_consent_withdrawn',
  'Loeschung erlaubt keine gleichzeitige Zielaenderung');
select lives_ok($$update public.weight_entries set deleted_at = now() where user_id = auth.uid()$$,
  'Widerruf erlaubt das Loeschen von Gewichtseintraegen');
select lives_ok($$update public.food_entries set deleted_at = now() where user_id = auth.uid()$$,
  'Widerruf erlaubt das Loeschen von Mahlzeiteneintraegen');
select lives_ok($$update public.user_goals set deleted_at = now() where user_id = auth.uid()$$,
  'Widerruf erlaubt das Loeschen von Zielen');

update public.diary_consents set granted = true where user_id = auth.uid();
select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000001'::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'save', now(), current_date, 1, current_date,
  jsonb_build_array(jsonb_build_object(
    'id', '30000000-0000-4000-8000-000000000001'::uuid,
    'logged_on', current_date, 'logged_at', now(), 'meal_type', 'lunch',
    'name', 'Haferflocken', 'quantity', 1, 'unit', 'portion', 'kcal', 180,
    'child_profile_id', null
  ))
) \gset saved_
update public.diary_consents set granted = false where user_id = auth.uid();
select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000002'::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'delete', now(), current_date, 1, null, '[]'::jsonb
) \gset deleted_
select ok((select deleted_at is not null and active_position_count = 0 and evidence_id = :'deleted_operation_id'::uuid
  from public.private_meal_logs where id = '20000000-0000-4000-8000-000000000001'::uuid),
  'Loeschung speichert Zustand und Evidence');
select ok((select deleted_at is not null from public.food_entries
  where id = '30000000-0000-4000-8000-000000000001'::uuid),
  'Die Mahlzeit und ihre Position verschwinden gemeinsam');
select throws_ok($$select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000003'::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'restore', now(), current_date, 1, null, '[]'::jsonb
)$$, '42501', 'diary_consent_withdrawn', 'Widerruf blockiert Restore');
update public.diary_consents set granted = true where user_id = auth.uid();
select lives_ok($$select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000004'::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'restore', now(), current_date, 1, null, '[]'::jsonb
)$$, 'Neue Zustimmung erlaubt Restore und Schreibvorgaenge');

select tests.authenticate_as('22222222-2222-2222-2222-222222222222');
select lives_ok($$update public.profiles set height_cm = 170 where id = auth.uid()$$,
  'Ein Konto ohne Entscheidung behaelt sein bisheriges Profilverhalten');

select * from finish();
rollback;

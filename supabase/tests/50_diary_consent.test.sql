begin;
\ir helpers.sql
select plan(14);
select tests.create_user('11111111-1111-1111-1111-111111111111','alice@example.com');
select tests.create_user('22222222-2222-2222-2222-222222222222','bob@example.com');
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select throws_ok($$insert into public.profile_food_rules(user_id,allergy_codes) values(auth.uid(),array['milk'])$$, '23514','food_rule_consent_required','Keine Gesundheitsdaten ohne Zustimmung');
insert into public.profile_food_rules(user_id,health_consent_version,custom_intolerances,disliked_foods)
values(auth.uid(),1,array['Test'],array['Pilze']);
select ok((select health_decided_by=auth.uid() and health_decided_at is not null from public.profile_food_rules),'Server dokumentiert die Entscheidung');
update public.profile_food_rules set custom_intolerances='{}';
select ok((select health_consent_version is null and disliked_foods=array['Pilze'] from public.profile_food_rules),'Widerruf erhält Vorlieben');
select throws_ok($$update public.profile_food_rules set allergy_codes=array['milk']$$,'23514','food_rule_consent_required','Alte Sitzung darf Widerruf nicht umgehen');
insert into public.diary_consents(user_id,version,granted) values(auth.uid(),1,true);
select lives_ok($$insert into public.weight_entries(user_id,weight_kg) values(auth.uid(),65)$$,'Gewicht mit Zustimmung');
update public.diary_consents set granted=false;
select throws_ok($$insert into public.weight_entries(user_id,weight_kg) values(auth.uid(),65)$$,'42501','diary_consent_withdrawn','Widerruf stoppt neue Einträge');
select lives_ok($$update public.weight_entries set deleted_at=now()$$,'Entfernen bleibt möglich');
select tests.authenticate_as('22222222-2222-2222-2222-222222222222');
select is_empty($$select * from public.diary_consents$$,'Keine fremden Entscheidungen');
select throws_ok($$insert into public.diary_consents(user_id,version,granted) values('11111111-1111-1111-1111-111111111111',1,true)$$,'42501',null,'Keine Zustimmung für andere');
select throws_ok($$insert into public.diary_consents(user_id,version,granted) values(auth.uid(),2,true)$$,'23514',null,'Unbekannte Fassung blockieren');
-- Build 162 liest alte private Daten und sendet sie bei jeder Profiländerung zurück.
select tests.as_postgres();
alter table public.profile_food_rules disable trigger record_profile_food_consent;
insert into public.profile_food_rules (user_id, custom_allergies)
values ('22222222-2222-2222-2222-222222222222', array['Test']);
alter table public.profile_food_rules enable trigger record_profile_food_consent;
select tests.authenticate_as('22222222-2222-2222-2222-222222222222');
select lives_ok($$
  insert into public.profile_food_rules (user_id, custom_allergies, disliked_foods)
  values (auth.uid(), array['Test'], array['Pilze'])
  on conflict (user_id) do update set
    custom_allergies = excluded.custom_allergies, disliked_foods = excluded.disliked_foods
$$, 'Unveränderte Altangaben blockieren keine Profiländerung');
select ok((select health_consent_version is null and health_decided_by is null and health_decided_at is null
  and disliked_foods = array['Pilze'] from public.profile_food_rules), 'Keine Einwilligung erfinden');
select throws_ok($$
  insert into public.profile_food_rules (user_id, custom_allergies)
  values (auth.uid(), array['Anderer Wert'])
  on conflict (user_id) do update set custom_allergies = excluded.custom_allergies
$$, '23514', 'food_rule_consent_required', 'Neue Gesundheitsangaben brauchen eine Entscheidung');
select lives_ok($$
  insert into public.profile_food_rules (user_id, custom_allergies)
  values (auth.uid(), '{}')
  on conflict (user_id) do update set custom_allergies = excluded.custom_allergies
$$, 'Build 162 kann Altangaben vollständig entfernen');
select * from finish();
rollback;

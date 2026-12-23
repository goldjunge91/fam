begin;
\ir helpers.sql

select plan(19);

select tests.create_user('84848484-8484-4848-8484-848484848484', 'assistant-owner@example.com');
select tests.create_user('85858585-8585-4858-8585-858585858585', 'assistant-member@example.com');
select tests.create_user('86868686-8686-4868-8686-868686868686', 'assistant-outsider@example.com');

insert into public.households (id, name, created_by)
values ('87878787-8787-4878-8787-878787878787', 'Assistant-Test', '84848484-8484-4848-8484-848484848484');
insert into public.household_members (household_id, user_id, role)
values
  ('87878787-8787-4878-8787-878787878787', '84848484-8484-4848-8484-848484848484', 'admin'),
  ('87878787-8787-4878-8787-878787878787', '85858585-8585-4858-8585-858585858585', 'member');

select ok(
  (select relrowsecurity from pg_class where oid = 'public.assistant_threads'::regclass),
  'assistant_threads hat RLS'
);
select ok(
  has_table_privilege('authenticated', 'public.assistant_threads', 'select,insert,update,delete'),
  'Mitglieder koennen Assistant-Chats verwalten'
);
select ok(
  not has_table_privilege('anon', 'public.assistant_threads', 'select,insert,update,delete'),
  'Anonyme Nutzer haben keinen Tabellenzugriff'
);

select tests.authenticate_as('84848484-8484-4848-8484-848484848484');
insert into public.assistant_threads (household_id, thread_id, title, model, messages, created_at, updated_at)
values (
  '87878787-8787-4878-8787-878787878787', 'chat_test_1', 'Gemeinsamer Chat', 'model',
  '[{"id":"m1","role":"user","text":"Hallo","createdAt":"2026-12-06T09:00:00.000Z"}]'::jsonb,
  '2026-12-06T09:00:00Z', '2026-12-06T09:00:00Z'
);
select is((select count(*)::integer from public.assistant_threads), 1, 'Ersteller sieht den Chat');

select tests.as_postgres();
select is(
  (select synced_by_user_id from public.assistant_message_origins where message_id = 'm1'),
  '84848484-8484-4848-8484-848484848484'::uuid,
  'der Server ordnet die neue Nachricht dem schreibenden Konto zu'
);

select tests.authenticate_as('85858585-8585-4858-8585-858585858585');
select is((select count(*)::integer from public.assistant_threads), 1, 'Anderes Haushaltsmitglied sieht den Chat');
update public.assistant_threads set title = 'Weitergeführt' where thread_id = 'chat_test_1';
select is((select title from public.assistant_threads where thread_id = 'chat_test_1'), 'Weitergeführt', 'Haushaltsmitglied kann den Chat fortsetzen');
update public.assistant_threads
set messages = messages || '[{"id":"m2","role":"user","text":"Antwort","authorId":"84848484-8484-4848-8484-848484848484"}]'::jsonb
where thread_id = 'chat_test_1';
select tests.as_postgres();
select is(
  (select synced_by_user_id from public.assistant_message_origins where message_id = 'm2'),
  '85858585-8585-4858-8585-858585858585'::uuid,
  'ein gefaelschtes Client-Autorfeld ersetzt die Server-Herkunft nicht'
);
select tests.authenticate_as('85858585-8585-4858-8585-858585858585');
select lives_ok(
  $$ update public.assistant_threads
     set messages = jsonb_set(messages, '{0,recipeShoppingMode}', '"shopping_allowed"'::jsonb)
     where thread_id = 'chat_test_1' $$,
  'Metadaten einer bestehenden Nachricht lassen sich aktualisieren'
);
select tests.as_postgres();
select is(
  (select synced_by_user_id from public.assistant_message_origins where message_id = 'm1'),
  '84848484-8484-4848-8484-848484848484'::uuid,
  'Metadaten-Updates aendern die gespeicherte Herkunft nicht'
);
select tests.authenticate_as('85858585-8585-4858-8585-858585858585');
select throws_ok(
  $$ update public.assistant_threads
     set messages = jsonb_set(messages, '{0,text}', '"Gefälscht"'::jsonb)
     where thread_id = 'chat_test_1' $$,
  'P0001', 'Gespeicherte Chatnachricht kann nicht geaendert werden',
  'ein Mitglied kann einer anderen Person keinen neuen Text zuschreiben'
);
select throws_ok(
  $$ select synced_by_user_id from public.assistant_message_origins $$,
  '42501', 'permission denied for table assistant_message_origins',
  'Clients koennen Server-Herkunft nicht direkt lesen oder aendern'
);
update public.assistant_threads
set deleted_at = now(), title = '', model = '', messages = '[]'::jsonb
where thread_id = 'chat_test_1';
select ok(
  (select deleted_at is not null and messages = '[]'::jsonb from public.assistant_threads where thread_id = 'chat_test_1'),
  'Geloeschte Chats behalten nur einen Tombstone ohne Nachrichten'
);

select tests.as_postgres();
delete from public.household_members
where household_id = '87878787-8787-4878-8787-878787878787'
  and user_id = '85858585-8585-4858-8585-858585858585';
select tests.authenticate_as('85858585-8585-4858-8585-858585858585');
select is((select count(*)::integer from public.assistant_threads), 0, 'Ausgetretenes Mitglied verliert den Chat-Zugriff');

select tests.authenticate_as('86868686-8686-4868-8686-868686868686');
select is((select count(*)::integer from public.assistant_threads), 0, 'Fremder Haushalt sieht den Chat nicht');
select throws_ok(
  $$insert into public.assistant_threads (household_id, thread_id, title, model, created_at, updated_at)
    values ('87878787-8787-4878-8787-878787878787', 'chat_forbidden', 'Nicht erlaubt', 'model', now(), now())$$,
  '42501', null, 'Nichtmitglied kann keinen Chat anlegen'
);
delete from public.assistant_threads where thread_id = 'chat_test_1';
select is((select count(*)::integer from public.assistant_threads), 0, 'Nichtmitglied kann den Chat nicht loeschen');

select tests.as_postgres();
select throws_ok(
  $$insert into public.assistant_threads (household_id, thread_id, title, model, messages, created_at, updated_at)
    values ('87878787-8787-4878-8787-878787878787', 'too_many', 'Zu viele Nachrichten', 'model',
      (select jsonb_agg(jsonb_build_object('id', n)) from generate_series(1, 61) as n), now(), now())$$,
  '23514', null, 'Die Tabelle lehnt mehr als 60 Nachrichten ab'
);
select is((select count(*)::integer from public.assistant_threads), 1, 'Der gueltige Haushalts-Chat bleibt erhalten');

select * from finish();
rollback;
